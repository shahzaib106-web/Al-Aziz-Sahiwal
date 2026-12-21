import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/supabase/auth";
import { AdminSettingsForm } from "@/components/admin/admin-settings-form";
import type { RestaurantSettingsRow } from "@/types/database.types";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const ctx = await getSessionContext();
  if (!ctx || !ctx.profile) redirect("/login");
  if (ctx.profile.role !== "admin") redirect("/admin/orders");

  const { data } = await ctx.supabase
    .from("restaurant_settings")
    .select("*")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  return <AdminSettingsForm settings={(data as RestaurantSettingsRow | null) || null} />;
}
