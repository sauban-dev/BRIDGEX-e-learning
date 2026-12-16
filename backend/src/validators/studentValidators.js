import { z } from "zod";
import { objectIdSchema } from "./adminValidators.js";

export const studentIdParamSchema = z.object({
  id: objectIdSchema
});

export const studentLessonParamSchema = z.object({
  id: objectIdSchema,
  lessonId: z.string().trim().min(1, "Lesson ID is required.").max(80)
});

export const studentCertParamSchema = z.object({
  certId: z.string().trim().min(1, "Certificate ID is required.").max(40)
});

export const lastLessonSchema = z
  .object({
    lessonId: z.string().trim().min(1, "Lesson ID is required.").max(80)
  })
  .strict();

export const attemptQuizSchema = z
  .object({
    answers: z.array(z.coerce.number().int().min(-1).max(3))
  })
  .strict();

export const reviewCourseSchema = z
  .object({
    rating: z.coerce.number().int().min(1).max(5),
    comment: z.string().trim().min(3, "Please enter a brief review.").max(2000)
  })
  .strict();

export const studentProfileSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120)
  })
  .strict();

export const studentSettingsSchema = z
  .object({
    lessonReminders: z.boolean(),
    quizDueDates: z.boolean(),
    newCourseAnnouncements: z.boolean(),
    showAchievements: z.boolean()
  })
  .strict();
