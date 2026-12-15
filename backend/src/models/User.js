import mongoose from "mongoose";
import { applyIdTransform } from "../utils/idTransform.js";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    phone: {
      type: String,
      trim: true,
      default: ""
    },
    passwordHash: {
      type: String,
      required: true,
      select: false
    },
    role: {
      type: String,
      enum: ["student", "instructor", "admin"],
      required: true,
      default: "student"
    },
    active: {
      type: Boolean,
      default: true
    },
    canCreate: {
      type: Boolean,
      default: true
    },
    settings: {
      type: Map,
      of: Boolean,
      default: {}
    },
    lastLoginAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

userSchema.index({ role: 1, active: 1, createdAt: -1 });
userSchema.index({ phone: 1 }, { sparse: true });

applyIdTransform(userSchema);

export const User = mongoose.model("User", userSchema);
