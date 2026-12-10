import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { AppError } from "../utils/errors";
import { env } from "./env";

let adminClient: SupabaseClient | null = null;
let authClient: SupabaseClient | null = null;

const serverAuthOptions = {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
  },
};

function requireSupabaseUrl(): string {
  if (!env.supabaseUrl) {
    throw new AppError(
      500,
      "CONFIGURATION_ERROR",
      "Supabase configuration is incomplete.",
    );
  }
  return env.supabaseUrl;
}

export function getSupabaseAdminClient(): SupabaseClient {
  if (adminClient) return adminClient;

  const url = requireSupabaseUrl();
  if (!env.supabaseServiceRoleKey) {
    throw new AppError(
      500,
      "CONFIGURATION_ERROR",
      "Supabase service configuration is incomplete.",
    );
  }

  adminClient = createClient(url, env.supabaseServiceRoleKey, serverAuthOptions);
  return adminClient;
}

export function getSupabaseAuthClient(): SupabaseClient {
  if (authClient) return authClient;

  const url = requireSupabaseUrl();
  const key = env.supabaseAnonKey || env.supabaseServiceRoleKey;
  if (!key) {
    throw new AppError(
      500,
      "CONFIGURATION_ERROR",
      "Supabase authentication configuration is incomplete.",
    );
  }

  authClient = createClient(url, key, serverAuthOptions);
  return authClient;
}
