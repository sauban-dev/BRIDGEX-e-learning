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
      required: false,
      default: "",
      select: false
    },
    authProvider: {
      type: String,
      enum: ["local", "google"],
      default: "local"
    },
    googleId: {
      type: String,
      trim: true,
      default: undefined
    },
    avatar: {
      type: String,
      trim: true,
      default: ""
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
    isDeleted: {
      type: Boolean,
      default: false
    },
    deletedAt: {
      type: Date,
      default: null
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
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

userSchema.index({ role: 1, active: 1, isDeleted: 1, createdAt: -1 });
userSchema.index({ phone: 1 }, { sparse: true });
userSchema.index({ googleId: 1 }, { unique: true, sparse: true });

applyIdTransform(userSchema);

export const User = mongoose.model("User", userSchema);
