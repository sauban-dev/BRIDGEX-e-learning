import mongoose from "mongoose";
import { applyIdTransform } from "../utils/idTransform.js";

const lessonSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    video: { type: String, trim: true, default: "" }
  },
  { _id: false }
);

const courseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 160
    },
    description: {
      type: String,
      trim: true,
      default: ""
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true
    },
    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    level: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced"],
      default: "Beginner"
    },
    status: {
      type: String,
      enum: ["draft", "pending", "published", "rejected"],
      default: "draft"
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: ""
    },
    submittedAt: {
      type: Date,
      default: Date.now
    },
    thumbnail: {
      type: String,
      default: ""
    },
    objectives: {
      type: [String],
      default: []
    },
    requirements: {
      type: [String],
      default: []
    },
    lessons: {
      type: [lessonSchema],
      default: []
    },
    price: {
      type: Number,
      min: 0,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

courseSchema.virtual("modulesCount").get(function getModulesCount() {
  return Array.isArray(this.lessons) ? this.lessons.length : 0;
});

courseSchema.index({ status: 1, category: 1 });
courseSchema.index({ instructor: 1, createdAt: -1 });
courseSchema.index({ title: "text", description: "text" });

applyIdTransform(courseSchema);

export const Course = mongoose.model("Course", courseSchema);
