import mongoose from "mongoose";
import { applyIdTransform } from "../utils/idTransform.js";

export const ACTIVITY_TYPES = [
  "Student registration",
  "Instructor registration",
  "Enrollment",
  "Course submission",
  "Quiz submission",
  "Certificate generation",
  "Course approval",
  "Admin action"
];

const activityLogSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ACTIVITY_TYPES,
      required: true
    },
    actor: {
      type: String,
      required: true,
      trim: true
    },
    details: {
      type: String,
      required: true,
      trim: true
    }
  },
  {
    timestamps: { createdAt: true, updatedAt: false }
  }
);

activityLogSchema.index({ type: 1, createdAt: -1 });
activityLogSchema.index({ createdAt: -1 });

applyIdTransform(activityLogSchema);

export const ActivityLog = mongoose.model("ActivityLog", activityLogSchema);
