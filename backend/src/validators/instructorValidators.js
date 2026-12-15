import { z } from "zod";
import { objectIdSchema } from "./adminValidators.js";

const MAX_THUMBNAIL_BYTES = 1024 * 1024; // 1 MB decoded

function validateThumbnailDataUrl(val) {
  if (!val) return true;
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(val);
  if (!match) return false;
  const base64 = match[2];
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  const decodedBytes = Math.floor((base64.length * 3) / 4) - padding;
  return decodedBytes <= MAX_THUMBNAIL_BYTES;
}

const quizQuestionSchema = z
  .object({
    q: z.string().trim().min(1, "Question text is required."),
    o: z.array(z.string().trim().min(1, "All 4 options are required.")).length(4),
    a: z.coerce.number().int().min(0).max(3),
    m: z.coerce.number().int().min(1).default(5)
  })
  .strict();

export const instructorIdParamSchema = z.object({
  id: objectIdSchema
});

export const instructorCreateCourseSchema = z
  .object({
    title: z.string().trim().min(3, "Course title must be at least 3 characters.").max(160),
    description: z.string().trim().min(1, "Course description is required."),
    cat: z.string().trim().min(1, "Category is required."),
    level: z.enum(["Beginner", "Intermediate", "Advanced"]).default("Beginner"),
    thumbnail: z
      .string()
      .optional()
      .default("")
      .refine(validateThumbnailDataUrl, {
        message: "Thumbnail must be a valid PNG, JPEG, or WebP data URL up to 1 MB."
      }),
    objectives: z.array(z.string().trim()).optional().default([]),
    requirements: z.array(z.string().trim()).optional().default([]),
    lessons: z
      .array(
        z
          .object({
            title: z.string().trim().min(1, "Lesson title is required."),
            video: z.string().trim().optional().default("")
          })
          .strict()
      )
      .optional()
      .default([]),
    quiz: z
      .object({
        pass: z.coerce.number().int().min(1).max(100).default(60),
        questions: z.array(quizQuestionSchema).optional().default([])
      })
      .strict()
      .optional(),
    status: z.enum(["draft", "pending"]).default("draft"),
    price: z.coerce.number().min(0).optional().default(0)
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.status === "pending" && data.lessons.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["lessons"],
        message: "Add at least one lesson before submitting."
      });
    }
  });

export const instructorCreateQuizSchema = z
  .object({
    title: z.string().trim().min(2, "Quiz title must be at least 2 characters.").max(160),
    course: z.string().trim().min(1, "Course title is required."),
    pass: z.coerce.number().int().min(1).max(100).default(60),
    questions: z.array(quizQuestionSchema).min(1, "Add at least one question.")
  })
  .strict();

export const instructorProfileSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120)
  })
  .strict();

export const instructorSettingsSchema = z
  .object({
    reviewNotifications: z.boolean(),
    approvalNotifications: z.boolean(),
    studentNotifications: z.boolean()
  })
  .strict();
