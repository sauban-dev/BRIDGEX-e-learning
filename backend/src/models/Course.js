import mongoose from "mongoose";
import { applyIdTransform } from "../utils/idTransform.js";

const resourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    url: { type: String, required: true, trim: true, maxlength: 1000 }
  },
  { _id: false }
);

const moduleLessonSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    videoUrl: { type: String, trim: true, default: "" },
    description: { type: String, trim: true, default: "" },
    duration: { type: String, trim: true, default: "" },
    resources: { type: [resourceSchema], default: [] }
  },
  { _id: true }
);

const moduleSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    description: { type: String, trim: true, default: "" },
    order: { type: Number, default: 0 },
    lessons: { type: [moduleLessonSchema], default: [] }
  },
  { _id: true }
);

const legacyLessonSchema = new mongoose.Schema(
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
    modules: {
      type: [moduleSchema],
      default: []
    },
    lessons: {
      type: [legacyLessonSchema],
      default: []
    },
    completionRules: {
      requireAllLessons: { type: Boolean, default: true },
      requireQuizPass: { type: Boolean, default: true }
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
  if (Array.isArray(this.modules) && this.modules.length > 0) {
    return this.modules.reduce(
      (sum, mod) => sum + (Array.isArray(mod.lessons) ? mod.lessons.length : 0),
      0
    );
  }
  return Array.isArray(this.lessons) ? this.lessons.length : 0;
});

courseSchema.index({ status: 1, category: 1 });
courseSchema.index({ status: 1, createdAt: -1 });
courseSchema.index({ instructor: 1, createdAt: -1 });
courseSchema.index({ instructor: 1, status: 1, createdAt: -1 });
courseSchema.index({ submittedAt: -1, createdAt: -1 });
courseSchema.index({ title: "text", description: "text" });

applyIdTransform(courseSchema);

export const Course = mongoose.model("Course", courseSchema);
