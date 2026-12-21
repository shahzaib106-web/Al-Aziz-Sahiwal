import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/supabase/auth";
import { AdminMenuManager } from "@/components/admin/admin-menu-manager";
import type {
  MenuCategoryRow,
  MenuItemOptionRow,
  MenuItemPriceRow,
  MenuItemRow
} from "@/types/database.types";

export const dynamic = "force-dynamic";

export default async function AdminMenuPage() {
  const ctx = await getSessionContext();
  if (!ctx || !ctx.profile) redirect("/login");
  if (ctx.profile.role !== "admin") redirect("/admin/orders");

  const [cats, items, prices, opts] = await Promise.all([
    ctx.supabase.from("menu_categories").select("*").order("sort_order", { ascending: true }),
    ctx.supabase.from("menu_items").select("*").order("sort_order", { ascending: true }),
    ctx.supabase.from("menu_item_prices").select("*"),
    ctx.supabase.from("menu_item_options").select("*").order("option_group", { ascending: true }).order("option_name", { ascending: true })
  ]);

  return (
    <AdminMenuManager
      categories={(cats.data || []) as MenuCategoryRow[]}
      items={(items.data || []) as MenuItemRow[]}
      prices={(prices.data || []) as MenuItemPriceRow[]}
      options={(opts.data || []) as MenuItemOptionRow[]}
    />
  );
}
