import "dotenv/config";
import { z } from "zod";
import { STORAGE_PROVIDERS } from "../types/storage";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(5000),
  MONGODB_URI: z.string().min(1),
  CLIENT_URL: z.string().url(),

  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default("15m"),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),

  OTP_EXPIRES_MINUTES: z.coerce.number().default(10),
  EMAIL_FROM: z.string().default("Skill Bridge <no-reply@skillbridge.local>"),
  RESEND_API_KEY: z.string().optional(),
  SMTP_HOST: z.string().default("smtp.gmail.com"),
  SMTP_PORT: z.coerce.number().default(465),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),

  GEMINI_API_KEY: z.string().optional(),
  GEMINI_CHAT_MODEL: z.string().default("gemini-2.5-flash"),
  GEMINI_EMBEDDING_MODEL: z.string().default("text-embedding-004"),
  EMBEDDING_DIM: z.coerce.number().default(768), // must equal numDimensions of the Atlas vector index
  ATLAS_VECTOR_INDEX: z.string().default("note_chunks_vector_index"),
  AI_MIN_SCORE: z.coerce.number().default(0.65), // minimum vector score to count as "found in the notes" (tune it)
  AI_NOTES_GEMINI_MODEL: z.string().default("gemini-3.1-flash-lite"),
  GROQ_API_KEY: z.string().optional(),
  GROQ_CHAT_MODEL: z.string().default("openai/gpt-oss-20b"),
  AI_DAILY_LIMIT: z.coerce.number().int().min(1).default(30),
  AI_SIGNED_URL_TTL_SECONDS: z.coerce.number().int().min(60).default(600),
  BANGLA_FONT_PATH: z.string().optional(),

  // Comma-separated, e.g. "student.xyz.edu.bd,xyz.edu.bd". Empty = allow any (dev only).
  ALLOWED_EMAIL_DOMAINS: z.string().default(""),
  MAX_UPLOAD_MB: z.coerce.number().default(20),
  STORAGE_PROVIDER: z.enum(STORAGE_PROVIDERS).default("gridfs"),
  STORAGE_BUCKET_NAME: z.string().min(1).default("uploads"),
  // S3-compatible object storage (Cloudflare R2 10 GB free / Backblaze B2 10 GB free / AWS S3)
  S3_ENDPOINT: z.string().optional(),
  S3_REGION: z.string().default("auto"),
  S3_BUCKET: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment variables:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

if (
  env.NODE_ENV === "production" &&
  (env.JWT_SECRET.startsWith("replace_with") || env.JWT_REFRESH_SECRET.startsWith("replace_with"))
) {
  console.error("Set real JWT secrets before running in production.");
  process.exit(1);
}

export const allowedEmailDomains = env.ALLOWED_EMAIL_DOMAINS.split(",")
  .map((d) => d.trim().toLowerCase())
  .filter(Boolean);
