import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
export const objectIdSchema = z.string().regex(objectIdRegex, "Invalid ID format.");

export const idParamSchema = z.object({
  id: objectIdSchema
});

export const certIdParamSchema = z.object({
  certId: z.string().trim().min(1, "Certificate ID is required.")
});

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
  q: z.string().trim().optional().default(""),
  status: z.string().trim().optional(),
  category: z.string().trim().optional(),
  course: z.string().trim().optional(),
  read: z.string().trim().optional(),
  rating: z.string().trim().optional(),
  type: z.string().trim().optional(),
  level: z.string().trim().optional()
});

export const updateAdminProfileSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your name.").max(120)
  })
  .strict();

export const updateAdminPasswordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password."),
    password: z.string().min(8, "New password must be at least 8 characters.").max(128)
  })
  .strict();

export const updateSettingsSchema = z
  .object({
    allowRegistrations: z.boolean(),
    requireApproval: z.boolean(),
    emailNotifications: z.boolean(),
    maintenanceMode: z.boolean(),
    certificateSignatories: z
      .object({
        leftName: z.string().trim().min(1).max(80).optional(),
        leftTitle: z.string().trim().min(1).max(80).optional(),
        rightName: z.string().trim().min(1).max(80).optional(),
        rightTitle: z.string().trim().min(1).max(80).optional(),
        organizationName: z.string().trim().min(1).max(100).optional(),
        websiteUrl: z.string().trim().min(1).max(100).optional()
      })
      .strict()
      .optional()
  })
  .strict();

export const toggleUserStatusSchema = z
  .object({
    active: z.boolean()
  })
  .strict();

export const toggleInstructorAccessSchema = z
  .object({
    canCreate: z.boolean()
  })
  .strict();

export const adminCreateStudentSchema = z
  .object({
    name: z.string().trim().min(2, "Enter the student's name.").max(120),
    email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
    password: z.string().min(8, "Password must be at least 8 characters.").max(128)
  })
  .strict();

export const adminUpdateCourseSchema = z
  .object({
    title: z.string().trim().min(3, "Title must be at least 3 characters.").max(160),
    description: z.string().trim().optional().default(""),
    level: z.enum(["Beginner", "Intermediate", "Advanced"]),
    categoryId: objectIdSchema
  })
  .strict();

export const rejectCourseSchema = z
  .object({
    reason: z.string().trim().min(10, "Give a reason of at least 10 characters.")
  })
  .strict();

export const categoryBodySchema = z
  .object({
    name: z.string().trim().min(2, "Category name must be at least 2 characters.").max(80)
  })
  .strict();

export const certificateStatusSchema = z
  .object({
    status: z.enum(["valid", "revoked"])
  })
  .strict();

export const moderateReviewSchema = z
  .object({
    hidden: z.boolean(),
    reason: z.string().trim().optional().default("")
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.hidden && data.reason.trim().length < 5) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["reason"],
        message: "Give a reason of at least 5 characters."
      });
    }
  });

export const updateInquiryStatusSchema = z
  .object({
    status: z.enum(["new", "in-progress", "resolved"]).optional(),
    isRead: z.boolean().optional()
  })
  .strict()
  .refine((d) => d.status !== undefined || d.isRead !== undefined, {
    message: "Provide status or isRead to update."
  });
