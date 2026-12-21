import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/supabase/auth";
import { AdminCategoriesManager } from "@/components/admin/admin-categories-manager";
import type { MenuCategoryRow } from "@/types/database.types";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const ctx = await getSessionContext();
  if (!ctx || !ctx.profile) redirect("/login");
  if (ctx.profile.role !== "admin") redirect("/admin/orders");

  const [cats, items] = await Promise.all([
    ctx.supabase.from("menu_categories").select("*").order("sort_order", { ascending: true }),
    ctx.supabase.from("menu_items").select("id, category_id")
  ]);

  const itemCounts: Record<string, number> = {};
  for (const it of items.data || []) {
    const cid = String(it.category_id);
    itemCounts[cid] = (itemCounts[cid] || 0) + 1;
  }

  return <AdminCategoriesManager categories={(cats.data || []) as MenuCategoryRow[]} itemCounts={itemCounts} />;
}
