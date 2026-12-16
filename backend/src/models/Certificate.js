import mongoose from "mongoose";
import { applyIdTransform } from "../utils/idTransform.js";

const certificateSchema = new mongoose.Schema(
  {
    certId: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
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
    studentName: {
      type: String,
      trim: true,
      default: ""
    },
    courseTitle: {
      type: String,
      trim: true,
      default: ""
    },
    instructorName: {
      type: String,
      trim: true,
      default: ""
    },
    issuedAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ["valid", "revoked"],
      default: "valid"
    }
  },
  {
    timestamps: true
  }
);

certificateSchema.index({ student: 1, course: 1 }, { unique: true });
certificateSchema.index({ student: 1, issuedAt: -1 });
certificateSchema.index({ issuedAt: -1 });

applyIdTransform(certificateSchema);

export const Certificate = mongoose.model("Certificate", certificateSchema);
