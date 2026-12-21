import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/supabase/auth";
import { AdminOrdersManager } from "@/components/admin/admin-orders-manager";
import type { OrderItemRow, OrderRow } from "@/types/database.types";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const ctx = await getSessionContext();
  if (!ctx || !ctx.profile) redirect("/login");

  const { data, error } = await ctx.supabase
    .from("orders")
    .select("*, order_items(*)")
    .order("created_at", { ascending: false })
    .limit(200);

  const orders = ((data || []) as Array<OrderRow & { order_items?: OrderItemRow[] }>).map((o) => ({
    ...o,
    order_items: Array.isArray(o.order_items) ? o.order_items : []
  }));

  return (
    <>
      {error ? (
        <div role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-sm font-semibold text-brand-red">
          Could not load orders: {error.message}
        </div>
      ) : null}
      <AdminOrdersManager initialOrders={orders} role={ctx.profile.role} userId={ctx.user.id} />
    </>
  );
}
