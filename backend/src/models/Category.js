import mongoose from "mongoose";
import { applyIdTransform } from "../utils/idTransform.js";

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80
    },
    nameLower: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
      select: false
    }
  },
  {
    timestamps: true
  }
);

categorySchema.pre("validate", function setLower(next) {
  if (this.name) {
    this.nameLower = this.name.trim().toLowerCase();
  }
  next();
});

applyIdTransform(categorySchema);

const origTransform = categorySchema.get("toJSON").transform;
categorySchema.set("toJSON", {
  virtuals: true,
  versionKey: false,
  transform(doc, ret) {
    origTransform(doc, ret);
    delete ret.nameLower;
    return ret;
  }
});

export const Category = mongoose.model("Category", categorySchema);
