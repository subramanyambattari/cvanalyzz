import { z } from "zod";

const envSchema = z.object({
  GROQ_API_KEY: z.string().min(1).optional(),
  GROQ_MODEL: z.string().min(1).default("openai/gpt-oss-20b"),
  DATABASE_URL: z.string().url().optional(),
  AUTH_SECRET: z.string().min(32).optional(),
  MAX_UPLOAD_SIZE_MB: z.coerce.number().int().positive().max(25).default(10),
  ANALYSIS_RATE_LIMIT: z.coerce.number().int().positive().max(100).default(10),
});

export const env = envSchema.parse({
  GROQ_API_KEY: process.env.GROQ_API_KEY,
  GROQ_MODEL: process.env.GROQ_MODEL,
  DATABASE_URL: process.env.DATABASE_URL,
  AUTH_SECRET: process.env.AUTH_SECRET,
  MAX_UPLOAD_SIZE_MB: process.env.MAX_UPLOAD_SIZE_MB,
  ANALYSIS_RATE_LIMIT: process.env.ANALYSIS_RATE_LIMIT,
});

export function requireGroqKey() {
  if (!env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is not configured.");
  }

  return env.GROQ_API_KEY;
}
