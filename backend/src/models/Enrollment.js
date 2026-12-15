import mongoose from "mongoose";
import { applyIdTransform } from "../utils/idTransform.js";

const enrollmentSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true
    },
    progress: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    status: {
      type: String,
      enum: ["in-progress", "completed"],
      default: "in-progress"
    },
    enrolledAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

enrollmentSchema.pre("save", function syncStatus(next) {
  this.status = this.progress >= 100 ? "completed" : "in-progress";
  next();
});

enrollmentSchema.index({ student: 1, course: 1 }, { unique: true });
enrollmentSchema.index({ course: 1, enrolledAt: -1 });
enrollmentSchema.index({ enrolledAt: -1 });

applyIdTransform(enrollmentSchema);

export const Enrollment = mongoose.model("Enrollment", enrollmentSchema);
