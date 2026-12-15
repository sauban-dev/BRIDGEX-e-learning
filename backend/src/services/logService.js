import { ActivityLog } from "../models/ActivityLog.js";

export async function recordLog(type, actor, details) {
  return ActivityLog.create({
    type,
    actor: actor || "System",
    details
  });
}
