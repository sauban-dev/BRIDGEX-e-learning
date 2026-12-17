import { z } from "zod";

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Full name must be at least 2 characters.").max(120),
    email: z.string().trim().email("Enter a valid email address.").toLowerCase(),
    phone: z.string().trim().max(30).optional().default(""),
    password: z.string().min(8, "Password must be at least 8 characters.").max(128),
    role: z.enum(["student", "instructor"], {
      errorMap: () => ({ message: "Role must be student or instructor." })
    })
  })
  .strict();

export const loginSchema = z
  .object({
    identifier: z.string().trim().min(1, "Email or phone number is required."),
    password: z.string().min(1, "Password is required."),
    role: z.enum(["student", "instructor", "admin"], {
      errorMap: () => ({ message: "Valid role is required." })
    })
  })
  .strict();

export const googleAuthSchema = z
  .object({
    credential: z.string().trim().min(10, "Google credential token is required."),
    role: z.enum(["student", "instructor", "admin"], {
      errorMap: () => ({ message: "Valid role is required." })
    }),
    mode: z.enum(["login", "register"]).optional().default("login")
  })
  .strict();
