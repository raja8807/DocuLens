import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

const apiRoot = path.resolve(__dirname, "../..");
const repoRoot = path.resolve(apiRoot, "../..");

const envCandidates = [
  path.join(apiRoot, ".env.local"),
  path.join(apiRoot, ".env"),
  path.join(repoRoot, ".env.local"),
  path.join(repoRoot, ".env"),
];

for (const envPath of envCandidates) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
  }
}

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  FRONTEND_URL: z.string().url().default("http://localhost:3000"),
  SUPABASE_URL: z.string().optional(),
  SUPABASE_ANON_KEY: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  SUPABASE_STORAGE_BUCKET: z.string().min(1).default("documents"),
  SUPABASE_SIGNED_URL_TTL_SECONDS: z.coerce.number().int().positive().default(60),
  DATABASE_URL: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_CHAT_MODEL: z.string().min(1).default("gemini-2.5-flash"),
  GEMINI_EMBEDDING_MODEL: z.string().min(1).default("gemini-embedding-001"),
  GEMINI_EMBEDDING_DIMENSIONS: z.coerce.number().int().positive().default(768),
});

const parsed = envSchema.parse(process.env);

export const env = {
  port: parsed.PORT,
  frontendUrl: parsed.FRONTEND_URL,
  supabaseUrl: parsed.SUPABASE_URL,
  supabaseAnonKey: parsed.SUPABASE_ANON_KEY,
  supabaseServiceRoleKey: parsed.SUPABASE_SERVICE_ROLE_KEY,
  supabaseStorageBucket: parsed.SUPABASE_STORAGE_BUCKET,
  supabaseSignedUrlTtlSeconds: parsed.SUPABASE_SIGNED_URL_TTL_SECONDS,
  databaseUrl: parsed.DATABASE_URL,
  geminiApiKey: parsed.GEMINI_API_KEY,
  geminiChatModel: parsed.GEMINI_CHAT_MODEL,
  geminiEmbeddingModel: parsed.GEMINI_EMBEDDING_MODEL,
  geminiEmbeddingDimensions: parsed.GEMINI_EMBEDDING_DIMENSIONS,
} as const;
