import { z } from "zod";
import { objectIdSchema } from "./adminValidators.js";

export const studentIdParamSchema = z.object({
  id: objectIdSchema
});

export const updateProgressSchema = z
  .object({
    progress: z.coerce.number().min(0).max(100)
  })
  .strict();

export const attemptQuizSchema = z
  .object({
    answers: z.array(z.coerce.number().int().min(-1).max(3))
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
