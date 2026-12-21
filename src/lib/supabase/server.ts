import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getDbSchema, getSupabasePublicEnv } from "@/lib/utils";

type AppSupabaseClient = SupabaseClient<any, string, string>;

export async function createClient(): Promise<AppSupabaseClient> {
  const { url, anonKey, isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) {
    throw new Error("Supabase public environment variables are not configured.");
  }
  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    db: { schema: getDbSchema() },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component — safe to ignore when middleware refreshes sessions.
        }
      }
    }
  });
}

export async function createPublicReadClient(): Promise<AppSupabaseClient> {
  const { url, anonKey, isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) {
    throw new Error("Supabase public environment variables are not configured.");
  }
  const cookieStore = await cookies();
  return createServerClient(url, anonKey, {
    db: { schema: getDbSchema() },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll() {
        // Anonymous public reads never mutate cookies.
      }
    }
  });
}
