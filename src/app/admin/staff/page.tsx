import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSessionContext } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getDbSchema } from "@/lib/utils";
import { AdminStaffManager } from "@/components/admin/admin-staff-manager";
import type { ProfileRow, UserRole } from "@/types/database.types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Staff & Roles — Admin",
  robots: { index: false, follow: false }
};

export default async function AdminStaffPage() {
  const ctx = await getSessionContext();
  if (!ctx || !ctx.profile) redirect("/login");
  if (ctx.profile.role !== "admin") redirect("/admin/orders");

  // ONLY profiles that belong to THIS database schema (al_aziz live or public fresh install).
  // We never list Supabase Auth users directly, so POS users never appear here.
  const { data } = await ctx.supabase
    .from("profiles")
    .select("id, full_name, role, created_at")
    .order("created_at", { ascending: true });

  const profiles = (data || []) as ProfileRow[];

  // Resolve emails only for user IDs already present in our schema's profiles table.
  const adminClient = createAdminClient();
  const staff = await Promise.all(
    profiles.map(async (p) => {
      let email = "";
      try {
        const { data: u } = await adminClient.auth.admin.getUserById(p.id);
        email = u.user?.email || "";
      } catch {
        email = "";
      }
      return {
        id: p.id,
        fullName: p.full_name,
        email,
        role: p.role as UserRole,
        createdAt: p.created_at
      };
    })
  );

  return (
    <AdminStaffManager
      staff={staff}
      currentUserId={ctx.user.id}
      schemaName={getDbSchema()}
    />
  );
}
