import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { z } from "zod";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const booleanFlag = z
  .union([z.boolean(), z.string()])
  .transform((val) => (typeof val === "boolean" ? val : val.toLowerCase() === "true"));

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required (see backend/.env.example)"),
  JWT_SECRET: z
    .string()
    .min(16, "JWT_SECRET must be at least 16 characters long (see backend/.env.example)"),
  JWT_EXPIRES_IN: z.string().min(1).default("1d"),
  CLIENT_ORIGIN: z.string().default("http://localhost:5173"),
  GOOGLE_CLIENT_ID: z.string().optional().default(""),
  SERVE_FRONTEND: booleanFlag.default(false),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info")
});

export function loadEnv(source = process.env) {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("\n");
    const message = [
      "BridgeX Backend configuration error:",
      issues,
      "Copy backend/.env.example to backend/.env and fill in valid values before starting the server."
    ].join("\n");
    const error = new Error(message);
    error.isConfigError = true;
    throw error;
  }
  return parsed.data;
}

let cachedEnv = null;

export function getEnv() {
  if (!cachedEnv) {
    cachedEnv = loadEnv();
  }
  return cachedEnv;
}

export function resetEnvCache() {
  cachedEnv = null;
}
