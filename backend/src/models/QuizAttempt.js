import mongoose from "mongoose";
import { applyIdTransform } from "../utils/idTransform.js";

const quizAttemptSchema = new mongoose.Schema(
  {
    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Quiz",
      required: true
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    score: {
      type: Number,
      required: true,
      min: 0
    },
    total: {
      type: Number,
      required: true,
      min: 1
    }
  },
  {
    timestamps: { createdAt: true, updatedAt: false }
  }
);

quizAttemptSchema.index({ quiz: 1, student: 1, createdAt: -1 });
quizAttemptSchema.index({ student: 1, createdAt: -1 });

applyIdTransform(quizAttemptSchema);

export const QuizAttempt = mongoose.model("QuizAttempt", quizAttemptSchema);
