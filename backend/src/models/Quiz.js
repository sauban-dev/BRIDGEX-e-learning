import mongoose from "mongoose";
import { applyIdTransform } from "../utils/idTransform.js";

const questionSchema = new mongoose.Schema(
  {
    q: { type: String, required: true, trim: true },
    o: {
      type: [String],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length === 4,
        message: "Each question must have exactly 4 options."
      }
    },
    a: { type: Number, required: true, min: 0, max: 3 },
    m: { type: Number, required: true, min: 1, default: 5 }
  },
  { _id: false }
);

const quizSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true
    },
    moduleId: {
      type: String,
      trim: true,
      default: ""
    },
    lessonId: {
      type: String,
      trim: true,
      default: ""
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 160
    },
    description: {
      type: String,
      trim: true,
      default: ""
    },
    passScore: {
      type: Number,
      required: true,
      min: 1,
      max: 100,
      default: 60
    },
    allowRetakes: {
      type: Boolean,
      default: true
    },
    maxAttempts: {
      type: Number,
      min: 0,
      default: 0
    },
    order: {
      type: Number,
      default: 0
    },
    questions: {
      type: [questionSchema],
      default: []
    }
  },
  {
    timestamps: true
  }
);

quizSchema.index({ course: 1, order: 1, createdAt: -1 });

applyIdTransform(quizSchema);

export const Quiz = mongoose.model("Quiz", quizSchema);
