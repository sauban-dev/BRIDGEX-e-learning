import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { Settings } from "../models/Settings.js";
import { ApiError } from "../utils/ApiError.js";
import { getEnv } from "../config/env.js";
import { asyncHandler } from "./asyncHandler.js";

async function authenticateFromToken(token) {
  if (!token) {
    throw new ApiError(401, "Authentication required.");
  }

  let payload;
  try {
    const env = getEnv();
    payload = jwt.verify(token, env.JWT_SECRET);
  } catch {
    throw new ApiError(401, "Invalid or expired token.");
  }

  const user = await User.findById(payload.sub);
  if (!user || user.isDeleted) {
    throw new ApiError(401, "Invalid or expired token.");
  }

  if (!user.active) {
    throw new ApiError(403, "Your account has been deactivated. Contact an administrator.");
  }

  const settings = await Settings.getPlatformSettings();
  if (settings.maintenanceMode && user.role !== "admin") {
    throw new ApiError(503, "Platform is currently under maintenance. Please try again later.");
  }

  return user;
}

export const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    throw new ApiError(401, "Authentication required.");
  }
  const token = header.slice(7).trim();
  req.user = await authenticateFromToken(token);
  next();
});

export const protectMediaToken = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || "";
  const bearer = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const queryToken = typeof req.query.token === "string" ? req.query.token.trim() : "";
  req.user = await authenticateFromToken(bearer || queryToken);
  next();
});

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, "Authentication required."));
    }
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, "You are not authorised to perform this action."));
    }
    return next();
  };
}
