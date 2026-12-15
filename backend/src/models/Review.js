import mongoose from "mongoose";
import { applyIdTransform } from "../utils/idTransform.js";

const auditEntrySchema = new mongoose.Schema(
  {
    admin: { type: String, required: true, trim: true },
    action: { type: String, enum: ["Hidden", "Restored"], required: true },
    reason: { type: String, trim: true, default: "" },
    at: { type: Date, default: Date.now }
  },
  { _id: false }
);

const reviewSchema = new mongoose.Schema(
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
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },
    comment: {
      type: String,
      trim: true,
      default: ""
    },
    hidden: {
      type: Boolean,
      default: false
    },
    audit: {
      type: [auditEntrySchema],
      default: []
    }
  },
  {
    timestamps: true
  }
);

reviewSchema.index({ course: 1, hidden: 1 });
reviewSchema.index({ createdAt: -1 });

applyIdTransform(reviewSchema);

export const Review = mongoose.model("Review", reviewSchema);
