import "server-only";

import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { getDbSchema } from "@/lib/utils";

type AppSupabaseClient = SupabaseClient<any, string, string>;

let cached: AppSupabaseClient | null = null;

/**
 * Server-only Supabase admin client using SUPABASE_SERVICE_ROLE_KEY.
 * NEVER import this file into a client component or prefix the key with NEXT_PUBLIC_.
 */
export function createAdminClient(): AppSupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!url || !serviceKey) {
    throw new Error("Supabase service role configuration is missing on the server.");
  }
  if (!cached) {
    cached = createSupabaseClient(url, serviceKey, {
      db: { schema: getDbSchema() },
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
    });
  }
  return cached;
}
