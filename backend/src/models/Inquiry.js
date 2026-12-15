import mongoose from "mongoose";
import { applyIdTransform } from "../utils/idTransform.js";

const inquirySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, trim: true, default: "" },
    subject: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 3000 },
    status: {
      type: String,
      enum: ["new", "in-progress", "resolved"],
      default: "new"
    }
  },
  {
    timestamps: true
  }
);

inquirySchema.index({ status: 1, createdAt: -1 });

applyIdTransform(inquirySchema);

export const Inquiry = mongoose.model("Inquiry", inquirySchema);
