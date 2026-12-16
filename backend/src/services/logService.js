import { ActivityLog } from "../models/ActivityLog.js";
import { invalidateCachePrefix } from "../utils/cache.js";

export async function recordLog(type, actor, details) {
  invalidateCachePrefix("stats:");
  return ActivityLog.create({
    type,
    actor: actor || "System",
    details
  });
}
