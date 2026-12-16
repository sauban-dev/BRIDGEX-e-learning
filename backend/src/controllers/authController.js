import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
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

  const existing = await User.findOne({ email: email.toLowerCase() }).lean();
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
    $or: [{ email: trimmed.toLowerCase() }, { phone: trimmed }]
  }).select("+passwordHash");

  if (!user) {
    await bcrypt.compare(password, DUMMY_HASH);
    throw new ApiError(401, "Invalid credentials");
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
