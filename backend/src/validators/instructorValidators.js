import { z } from "zod";
import { objectIdSchema } from "./adminValidators.js";

const MAX_THUMBNAIL_BYTES = 5 * 1024 * 1024; // 5 MB

function validateThumbnailValue(val) {
  if (!val) return true;
  if (/^(\/api\/media\/thumbnails\/|https?:\/\/)/i.test(val)) return true;
  const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(val);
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

const resourceSchema = z
  .object({
    title: z.string().trim().min(1, "Resource title is required.").max(160),
    url: z.string().trim().min(1, "Resource URL is required.").max(1000)
  })
  .strict();

const mediaMetaInputSchema = z
  .object({
    fileName: z.string().trim().min(1).max(260),
    originalName: z.string().trim().max(260).optional().default(""),
    mimeType: z.string().trim().max(120).optional().default(""),
    size: z.coerce.number().min(0).optional().default(0),
    url: z.string().trim().min(1).max(500)
  })
  .strict();

const courseNoteInputSchema = z
  .object({
    id: z.string().trim().optional(),
    title: z.string().trim().min(1, "Note title is required.").max(180),
    description: z.string().trim().max(1000).optional().default(""),
    scope: z.enum(["course", "module", "lesson"]).optional().default("course"),
    moduleId: z.string().trim().optional().default(""),
    lessonId: z.string().trim().optional().default(""),
    moduleIndex: z.coerce.number().int().min(-1).optional(),
    lessonIndex: z.coerce.number().int().min(-1).optional(),
    fileName: z.string().trim().min(1).max(260),
    originalName: z.string().trim().max(260).optional().default(""),
    mimeType: z.string().trim().max(120).optional().default("application/pdf"),
    size: z.coerce.number().min(0).optional().default(0),
    url: z.string().trim().min(1).max(500)
  })
  .strict();

const moduleLessonInputSchema = z
  .object({
    id: z.string().trim().optional(),
    title: z.string().trim().min(1, "Video title is required.").max(180),
    contentType: z
      .enum(["recorded_video", "external_url"], {
        errorMap: () => ({
          message:
            "Video lessons only support recorded video upload or video URL. Upload PDF notes in Study Materials."
        })
      })
      .optional()
      .default("external_url"),
    videoUrl: z.string().trim().max(1000).optional().default(""),
    video: z.string().trim().max(1000).optional().default(""),
    videoFile: mediaMetaInputSchema.nullable().optional(),
    description: z.string().trim().max(4000).optional().default(""),
    duration: z.string().trim().max(40).optional().default(""),
    resources: z.array(resourceSchema).optional().default([])
  })
  .strict();

const moduleInputSchema = z
  .object({
    id: z.string().trim().optional(),
    title: z.string().trim().min(1, "Module title is required.").max(180),
    description: z.string().trim().max(2000).optional().default(""),
    order: z.coerce.number().int().min(0).optional().default(0),
    lessons: z.array(moduleLessonInputSchema).optional().default([])
  })
  .strict();

const completionRulesSchema = z
  .object({
    requireAllLessons: z.boolean().optional().default(true),
    requireQuizPass: z.boolean().optional().default(true)
  })
  .strict();

const embeddedQuizInputSchema = z
  .object({
    id: z.string().trim().optional(),
    title: z.string().trim().min(2).max(160).optional(),
    description: z.string().trim().max(1000).optional().default(""),
    moduleId: z.string().trim().optional().default(""),
    lessonId: z.string().trim().optional().default(""),
    moduleIndex: z.coerce.number().int().min(-1).optional(),
    lessonIndex: z.coerce.number().int().min(-1).optional(),
    pass: z.coerce.number().int().min(1).max(100).default(60),
    allowRetakes: z.boolean().optional().default(true),
    maxAttempts: z.coerce.number().int().min(0).optional().default(0),
    questions: z.array(quizQuestionSchema).optional().default([])
  })
  .strict();

export const instructorIdParamSchema = z.object({
  id: objectIdSchema
});

export const instructorCourseBodySchema = z
  .object({
    title: z.string().trim().min(3, "Course title must be at least 3 characters.").max(160),
    description: z.string().trim().min(1, "Course description is required."),
    cat: z.string().trim().min(1, "Category is required."),
    level: z.enum(["Beginner", "Intermediate", "Advanced"]).default("Beginner"),
    thumbnail: z
      .string()
      .optional()
      .default("")
      .refine(validateThumbnailValue, {
        message: "Thumbnail must be an uploaded JPG/JPEG/PNG/WebP image or valid URL."
      }),
    objectives: z.array(z.string().trim()).optional().default([]),
    requirements: z.array(z.string().trim()).optional().default([]),
    modules: z.array(moduleInputSchema).optional().default([]),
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
    notes: z.array(courseNoteInputSchema).optional().default([]),
    completionRules: completionRulesSchema.optional(),
    quiz: embeddedQuizInputSchema.optional(),
    quizzes: z.array(embeddedQuizInputSchema).optional().default([]),
    status: z.enum(["draft", "pending"]).default("draft"),
    price: z.coerce.number().min(0).optional().default(0)
  })
  .strict()
  .superRefine((data, ctx) => {
    const moduleLessonCount = (data.modules || []).reduce(
      (sum, m) => sum + (m.lessons?.length || 0),
      0
    );
    const totalLessons = moduleLessonCount + (data.lessons?.length || 0);
    if (data.status === "pending" && totalLessons === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["modules"],
        message: "Add at least one module and lesson before submitting."
      });
    }
  });

export const instructorCreateCourseSchema = instructorCourseBodySchema;

export const instructorCreateQuizSchema = z
  .object({
    title: z.string().trim().min(2, "Quiz title must be at least 2 characters.").max(160),
    course: z.string().trim().min(1, "Course title is required."),
    moduleId: z.string().trim().optional().default(""),
    lessonId: z.string().trim().optional().default(""),
    description: z.string().trim().max(1000).optional().default(""),
    pass: z.coerce.number().int().min(1).max(100).default(60),
    allowRetakes: z.boolean().optional().default(true),
    maxAttempts: z.coerce.number().int().min(0).optional().default(0),
    questions: z.array(quizQuestionSchema).min(1, "Add at least one question.")
  })
  .strict();

export const instructorUpdateQuizSchema = z
  .object({
    title: z.string().trim().min(2, "Quiz title must be at least 2 characters.").max(160),
    course: z.string().trim().min(1).optional(),
    moduleId: z.string().trim().optional().default(""),
    lessonId: z.string().trim().optional().default(""),
    description: z.string().trim().max(1000).optional().default(""),
    pass: z.coerce.number().int().min(1).max(100).default(60),
    allowRetakes: z.boolean().optional().default(true),
    maxAttempts: z.coerce.number().int().min(0).optional().default(0),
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
