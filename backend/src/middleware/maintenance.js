import { Settings } from "../models/Settings.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "./asyncHandler.js";

export const checkMaintenance = asyncHandler(async (_req, _res, next) => {
  const settings = await Settings.getPlatformSettings();
  if (settings.maintenanceMode) {
    throw new ApiError(503, "Platform is currently under maintenance. Please try again later.");
  }
  next();
});
