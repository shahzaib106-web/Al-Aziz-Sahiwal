import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, Clock, DollarSign, ListOrdered, ShoppingBag } from "lucide-react";
import { getSessionContext } from "@/lib/supabase/auth";
import { ORDER_STATUS_LABELS } from "@/lib/constants/brand";
import { formatPkr } from "@/lib/pricing/pricing";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const ctx = await getSessionContext();
  if (!ctx || !ctx.profile) redirect("/login");
  if (ctx.profile.role === "staff") redirect("/admin/orders");

  const todayStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());
  const todayStartIso = `${todayStr}T00:00:00+05:00`;

  const [allRes, todayRes, pendingRes, completedRes, todayOrdersRes, itemsRes, logsRes] =
    await Promise.all([
      ctx.supabase.from("orders").select("id", { count: "exact", head: true }),
      ctx.supabase
        .from("orders")
        .select("id", { count: "exact", head: true })
        .gte("created_at", todayStartIso),
      ctx.supabase
        .from("orders")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
      ctx.supabase
        .from("orders")
        .select("id", { count: "exact", head: true })
        .eq("status", "completed"),
      ctx.supabase
        .from("orders")
        .select("total_pkr, status")
        .gte("created_at", todayStartIso),
      ctx.supabase.from("order_items").select("item_name_en_snapshot, quantity").limit(2000),
      ctx.supabase
        .from("admin_audit_logs")
        .select("id, action, entity_type, created_at")
        .order("created_at", { ascending: false })
        .limit(8)
    ]);

  const todayRevenue = (todayOrdersRes.data || [])
    .filter((o: { status: string }) => o.status !== "cancelled")
    .reduce((sum: number, o: { total_pkr: number }) => sum + Number(o.total_pkr || 0), 0);

  const dishCounts = new Map<string, number>();
  for (const row of itemsRes.data || []) {
    const name = String(row.item_name_en_snapshot);
    dishCounts.set(name, (dishCounts.get(name) || 0) + Number(row.quantity || 0));
  }
  const popularDishes = Array.from(dishCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const stats = [
    { label: "Total Orders", value: String(allRes.count ?? 0), icon: ListOrdered, testId: "stat-total-orders" },
    { label: "Today's Orders", value: String(todayRes.count ?? 0), icon: ShoppingBag, testId: "stat-today-orders" },
    { label: "Pending Orders", value: String(pendingRes.count ?? 0), icon: Clock, testId: "stat-pending-orders" },
    { label: "Completed Orders", value: String(completedRes.count ?? 0), icon: CheckCircle2, testId: "stat-completed-orders" },
    { label: "Today's Revenue", value: formatPkr(todayRevenue), icon: DollarSign, testId: "stat-today-revenue" }
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-brand-ink">Dashboard Overview</h1>
        <p className="mt-1 text-sm text-brand-muted">Live restaurant statistics from your order database.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map((s) => (
          <div
            key={s.label}
            data-testid={s.testId}
            className="rounded-2xl border border-brand-line bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-muted">{s.label}</span>
              <s.icon className="h-4 w-4 text-brand-red" />
            </div>
            <p className="mt-3 text-2xl font-extrabold text-brand-ink">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section data-testid="popular-dishes" className="rounded-2xl border border-brand-line bg-white p-6 shadow-sm">
          <h2 className="font-serif text-xl font-semibold text-brand-ink">Popular Dishes</h2>
          <p className="text-xs text-brand-muted">Ranked by quantity ordered across all saved orders.</p>
          {popularDishes.length > 0 ? (
            <ul className="mt-4 divide-y divide-brand-line">
              {popularDishes.map(([name, count], idx) => (
                <li key={name} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="font-medium text-brand-ink">
                    {idx + 1}. {name}
                  </span>
                  <span className="rounded-full bg-brand-cream px-2.5 py-0.5 text-xs font-bold text-brand-red">
                    {count} ordered
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 rounded-xl bg-brand-cream p-4 text-sm text-brand-muted">
              Popular dishes will appear here automatically once customer orders start arriving.
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-brand-line bg-white p-6 shadow-sm">
          <h2 className="font-serif text-xl font-semibold text-brand-ink">Recent Admin Activity</h2>
          <p className="text-xs text-brand-muted">Audit trail recorded automatically by PostgreSQL triggers.</p>
          {(logsRes.data || []).length > 0 ? (
            <ul className="mt-4 space-y-2.5 text-xs text-brand-ink">
              {(logsRes.data || []).map((log: { id: string; action: string; entity_type: string; created_at: string }) => (
                <li key={log.id} className="flex items-center justify-between gap-3 rounded-lg bg-brand-cream px-3 py-2">
                  <span className="font-semibold">{log.action.replaceAll("_", " ")}</span>
                  <span className="text-brand-muted">{new Date(log.created_at).toLocaleString("en-PK", { timeZone: "Asia/Karachi" })}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 rounded-xl bg-brand-cream p-4 text-sm text-brand-muted">
              No audit events yet. Menu, price, category, settings and order status changes will be logged here.
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/admin/orders"
              className="inline-flex min-h-[42px] items-center rounded-full bg-brand-red px-5 text-xs font-bold text-white"
            >
              Manage Orders
            </Link>
            <Link
              href="/admin/audit-logs"
              className="inline-flex min-h-[42px] items-center rounded-full border border-brand-line bg-brand-cream px-5 text-xs font-bold text-brand-ink"
            >
              View Audit Log
            </Link>
            <Link
              href="/admin/menu"
              className="inline-flex min-h-[42px] items-center rounded-full border border-brand-red px-5 text-xs font-bold text-brand-red"
            >
              Manage Menu
            </Link>
          </div>
        </section>
      </div>
      <p className="text-xs text-brand-muted">Statuses tracked: {Object.values(ORDER_STATUS_LABELS).join(", ")}</p>
    </div>
  );
}
