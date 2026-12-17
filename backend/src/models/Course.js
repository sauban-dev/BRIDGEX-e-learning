import mongoose from "mongoose";
import { applyIdTransform } from "../utils/idTransform.js";

const resourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    url: { type: String, required: true, trim: true, maxlength: 1000 }
  },
  { _id: false }
);

const mediaMetaSchema = new mongoose.Schema(
  {
    fileName: { type: String, trim: true, default: "" },
    originalName: { type: String, trim: true, default: "" },
    mimeType: { type: String, trim: true, default: "" },
    size: { type: Number, min: 0, default: 0 },
    url: { type: String, trim: true, default: "" }
  },
  { _id: false }
);

const courseNoteSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    description: { type: String, trim: true, maxlength: 1000, default: "" },
    scope: {
      type: String,
      enum: ["course", "module", "lesson"],
      default: "course"
    },
    moduleId: { type: String, trim: true, default: "" },
    lessonId: { type: String, trim: true, default: "" },
    fileName: { type: String, required: true, trim: true },
    originalName: { type: String, trim: true, default: "" },
    mimeType: { type: String, trim: true, default: "application/pdf" },
    size: { type: Number, min: 0, default: 0 },
    url: { type: String, trim: true, default: "" },
    createdAt: { type: Date, default: Date.now }
  },
  { _id: true }
);

const moduleLessonSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    contentType: {
      type: String,
      enum: ["recorded_video", "external_url", "pdf_note", "text"],
      default: "external_url"
    },
    videoUrl: { type: String, trim: true, default: "" },
    videoFile: { type: mediaMetaSchema, default: undefined },
    pdfNote: { type: mediaMetaSchema, default: undefined },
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
    archivedInstructorName: {
      type: String,
      trim: true,
      default: ""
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
    notes: {
      type: [courseNoteSchema],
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
