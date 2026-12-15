import mongoose from "mongoose";
import { applyIdTransform } from "../utils/idTransform.js";

const leadSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    countryCode: { type: String, required: true, trim: true, maxlength: 20 },
    email: { type: String, required: true, trim: true, lowercase: true },
    audience: {
      type: String,
      enum: ["school", "college"],
      required: true
    },
    interest: { type: String, required: true, trim: true, maxlength: 160 },
    status: {
      type: String,
      enum: ["new", "contacted", "converted"],
      default: "new"
    }
  },
  {
    timestamps: true
  }
);

leadSchema.index({ createdAt: -1 });

applyIdTransform(leadSchema);

export const Lead = mongoose.model("Lead", leadSchema);
