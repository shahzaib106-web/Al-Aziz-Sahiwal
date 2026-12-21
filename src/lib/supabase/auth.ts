import "server-only";

import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/types/database.types";

export interface SessionContext {
  supabase: SupabaseClient<any, string, string>;
  user: User;
  profile: { id: string; full_name: string; role: UserRole } | null;
}

/**
 * Reads the current cookie-based Supabase Auth session and verifies the profile role
 * in the configured database schema (al_aziz live, or public on fresh projects).
 */
export async function getSessionContext(): Promise<SessionContext | null> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error
    } = await supabase.auth.getUser();
    if (error || !user) return null;

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, full_name, role")
      .eq("id", user.id)
      .maybeSingle();

    return {
      supabase,
      user,
      profile: profile as SessionContext["profile"]
    };
  } catch {
    return null;
  }
}

export async function requireRole(roles: UserRole[]): Promise<SessionContext | null> {
  const ctx = await getSessionContext();
  if (!ctx || !ctx.profile || !roles.includes(ctx.profile.role)) return null;
  return ctx;
}

export async function requireAdmin(): Promise<SessionContext | null> {
  return requireRole(["admin"]);
}
