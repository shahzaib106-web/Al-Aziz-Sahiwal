"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getDbSchema, getSupabasePublicEnv } from "@/lib/utils";

type AppSupabaseClient = SupabaseClient<any, string, string>;

let browserClient: AppSupabaseClient | null = null;

export function createClient(): AppSupabaseClient {
  const { url, anonKey, isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
  }
  if (!browserClient) {
    browserClient = createBrowserClient(url, anonKey, {
      db: { schema: getDbSchema() },
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
  }
  return browserClient;
}
