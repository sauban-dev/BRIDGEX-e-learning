import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import { User, Settings } from "../models/index.js";
import { ApiError } from "../utils/ApiError.js";
import { getEnv } from "../config/env.js";
import { recordLog } from "../services/logService.js";
import { notificationService } from "../services/notificationService.js";

const DUMMY_HASH = "$2a$12$C6UzMDM.H6dfI/f/IKcEeO6tY5fN8M8M5o2W7y7i8G9t2lN8eV1eW";

function signToken(user) {
  const env = getEnv();
  return jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN
  });
}

function formatAuthUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    avatar: user.avatar || "",
    authProvider: user.authProvider || "local",
    role: user.role,
    canCreate: user.role === "instructor" ? user.canCreate !== false : undefined,
    createdAt: user.createdAt
  };
}

export async function register(req, res) {
  const { name, email, phone, password, role } = req.body;

  const settings = await Settings.getPlatformSettings();
  if (!settings.allowRegistrations) {
    throw new ApiError(403, "Registrations are currently closed.");
  }

  const existing = await User.findOne({
    email: email.toLowerCase(),
    isDeleted: { $ne: true }
  }).lean();
  if (existing) {
    throw new ApiError(409, "An account with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const canCreate = role === "instructor" ? !settings.requireApproval : true;

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    phone: phone || "",
    passwordHash,
    authProvider: "local",
    role,
    active: true,
    canCreate
  });

  await recordLog(
    role === "instructor" ? "Instructor registration" : "Student registration",
    user.name,
    role === "instructor" ? "Registered as an instructor" : "Registered a new account"
  );

  await notificationService.notify({
    to: user.email,
    subject: "Welcome to BridgeX",
    event: "user.registered"
  });

  const token = signToken(user);
  res.status(201).json({ token, user: formatAuthUser(user) });
}

export async function login(req, res) {
  const { identifier, password, role } = req.body;
  const trimmed = identifier.trim();

  const user = await User.findOne({
    isDeleted: { $ne: true },
    $or: [{ email: trimmed.toLowerCase() }, { phone: trimmed }]
  }).select("+passwordHash");

  if (!user) {
    await bcrypt.compare(password, DUMMY_HASH);
    throw new ApiError(401, "Invalid credentials");
  }

  if (!user.passwordHash) {
    throw new ApiError(
      401,
      "This account uses Google Sign-In. Please continue with Google."
    );
  }

  const passwordOk = await bcrypt.compare(password, user.passwordHash);
  if (!passwordOk) {
    throw new ApiError(401, "Invalid credentials");
  }

  if (!user.active) {
    throw new ApiError(403, "Your account has been deactivated. Contact an administrator.");
  }

  const settings = await Settings.getPlatformSettings();
  if (settings.maintenanceMode && user.role !== "admin") {
    throw new ApiError(503, "Platform is currently under maintenance. Only administrators can sign in.");
  }

  if (user.role !== role) {
    throw new ApiError(403, "This account does not belong to the selected portal.");
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signToken(user);
  res.json({ token, user: formatAuthUser(user) });
}

export async function googleAuth(req, res) {
  const env = getEnv();
  if (!env.GOOGLE_CLIENT_ID) {
    throw new ApiError(
      503,
      "Google Sign-In is not configured on the server (set GOOGLE_CLIENT_ID in backend/.env)."
    );
  }

  const { credential, role } = req.body;
  const client = new OAuth2Client(env.GOOGLE_CLIENT_ID);

  let ticket;
  try {
    ticket = await client.verifyIdToken({
      idToken: credential,
      audience: env.GOOGLE_CLIENT_ID
    });
  } catch {
    throw new ApiError(401, "Invalid or expired Google credential.");
  }

  const payload = ticket.getPayload();
  if (!payload || !payload.email || !payload.email_verified) {
    throw new ApiError(401, "Google account email must be verified.");
  }

  const googleId = payload.sub;
  const email = payload.email.toLowerCase().trim();
  const displayName = (payload.name || email.split("@")[0]).trim();
  const avatar = payload.picture || "";

  const settings = await Settings.getPlatformSettings();

  // Look up by googleId OR exact verified email; never merge by display name.
  let user = await User.findOne({
    isDeleted: { $ne: true },
    $or: [{ googleId }, { email }]
  });

  if (!user) {
    if (role === "admin") {
      throw new ApiError(
        403,
        "No administrator account is registered for this Google email."
      );
    }
    if (settings.maintenanceMode) {
      throw new ApiError(
        503,
        "Platform is currently under maintenance. Only administrators can sign in."
      );
    }
    if (!settings.allowRegistrations) {
      throw new ApiError(403, "Registrations are currently closed.");
    }

    const canCreate = role === "instructor" ? !settings.requireApproval : true;
    user = await User.create({
      name: displayName,
      email,
      authProvider: "google",
      googleId,
      avatar,
      role,
      active: true,
      canCreate,
      lastLoginAt: new Date()
    });

    await recordLog(
      role === "instructor" ? "Instructor registration" : "Student registration",
      user.name,
      `Registered via Google (${user.email})`
    );
  } else {
    if (!user.active) {
      throw new ApiError(403, "Your account has been deactivated. Contact an administrator.");
    }
    if (settings.maintenanceMode && user.role !== "admin") {
      throw new ApiError(
        503,
        "Platform is currently under maintenance. Only administrators can sign in."
      );
    }
    if (user.googleId && user.googleId !== googleId) {
      throw new ApiError(
        403,
        "This email is linked to a different Google account identity."
      );
    }
    if (user.role !== role) {
      throw new ApiError(
        403,
        `This Google account (${user.email}) is registered as ${user.role}. Select the ${user.role} portal to sign in.`
      );
    }

    user.googleId = user.googleId || googleId;
    if (avatar && !user.avatar) user.avatar = avatar;
    user.lastLoginAt = new Date();
    await user.save();
  }

  const token = signToken(user);
  res.json({ token, user: formatAuthUser(user) });
}

export async function me(req, res) {
  res.json({ user: formatAuthUser(req.user) });
}

export async function refresh(req, res) {
  const token = signToken(req.user);
  res.json({ token, user: formatAuthUser(req.user) });
}

export async function logout(_req, res) {
  res.status(204).send();
}
