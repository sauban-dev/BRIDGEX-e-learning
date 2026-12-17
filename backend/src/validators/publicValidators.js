import { z } from "zod";

export const coursesQuerySchema = z.object({
  q: z.string().trim().optional().default(""),
  category: z.string().trim().optional().default("all"),
  level: z.string().trim().optional().default("all"),
  price: z.enum(["free", "paid", "all", ""]).optional().default("all"),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(12)
});

export const createInquirySchema = z
  .object({
    name: z.string().trim().min(1, "Name is required.").max(120),
    email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
    phone: z.string().trim().max(30).optional().default(""),
    subject: z.string().trim().min(1, "Subject is required.").max(160),
    message: z.string().trim().min(1, "Message is required.").max(3000)
  })
  .strict();

export const createLeadSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required.").max(120),
    phone: z.string().trim().min(1, "Phone number is required.").max(30),
    countryCode: z.string().trim().min(1, "Country code is required.").max(20),
    email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
    audience: z.enum(["school", "college"], {
      errorMap: () => ({ message: "Audience must be school or college." })
    }),
    interest: z.string().trim().min(1, "Interest is required.").max(160)
  })
  .strict();

export const publicCertParamSchema = z.object({
  certId: z.string().trim().min(1, "Certificate ID is required.").max(40)
});

export const publicCourseIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid course ID.")
});
