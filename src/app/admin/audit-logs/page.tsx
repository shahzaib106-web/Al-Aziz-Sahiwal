import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSessionContext } from "@/lib/supabase/auth";
import type { AdminAuditLogRow } from "@/types/database.types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Audit Log — Admin",
  robots: { index: false, follow: false }
};

export default async function AdminAuditLogsPage() {
  const ctx = await getSessionContext();
  if (!ctx || !ctx.profile) redirect("/login");
  if (ctx.profile.role !== "admin") redirect("/admin/orders");

  // RLS policy "Admins can view audit logs" restricts rows via is_admin() in this schema.
  const { data, error } = await ctx.supabase
    .from("admin_audit_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  const logs = (data || []) as AdminAuditLogRow[];
  const actorIds = Array.from(new Set(logs.map((l) => l.actor_user_id).filter((v): v is string => Boolean(v))));

  const nameById = new Map<string, string>();
  if (actorIds.length > 0) {
    const { data: profs } = await ctx.supabase.from("profiles").select("id, full_name").in("id", actorIds);
    for (const p of (profs || []) as Array<{ id: string; full_name: string }>) {
      nameById.set(p.id, p.full_name);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-brand-ink">Admin Audit Log</h1>
        <p className="mt-1 text-sm text-brand-muted">
          Latest 200 actions recorded automatically by PostgreSQL triggers on menu, prices, options, categories, settings, staff profiles and order statuses. Staff cannot view this page.
        </p>
      </div>

      {error ? (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm font-semibold text-brand-red">
          Could not load audit log: {error.message}
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border border-brand-line bg-white shadow-sm" data-testid="audit-logs-list">
        {logs.length === 0 ? (
          <p className="p-8 text-center text-sm text-brand-muted" data-testid="audit-logs-empty">
            No audit events recorded yet.
          </p>
        ) : (
          <table className="min-w-full divide-y divide-brand-line text-left text-xs">
            <thead className="bg-brand-cream text-brand-muted">
              <tr>
                <th className="px-4 py-3 font-bold">When (PKT)</th>
                <th className="px-4 py-3 font-bold">Action</th>
                <th className="px-4 py-3 font-bold">Entity</th>
                <th className="px-4 py-3 font-bold">By</th>
                <th className="px-4 py-3 font-bold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-line">
              {logs.map((l) => (
                <tr key={l.id} data-testid={`audit-row-${l.id}`}>
                  <td className="whitespace-nowrap px-4 py-3 text-brand-muted">
                    {new Date(l.created_at).toLocaleString("en-PK", { timeZone: "Asia/Karachi" })}
                  </td>
                  <td className="px-4 py-3 font-bold text-brand-ink">{l.action.replaceAll("_", " ")}</td>
                  <td className="px-4 py-3 text-brand-ink">
                    <span className="font-semibold">{l.entity_type}</span>
                    {l.entity_id ? <span className="block font-mono text-[11px] text-brand-muted">{l.entity_id}</span> : null}
                  </td>
                  <td className="px-4 py-3 text-brand-ink">
                    {l.actor_user_id ? nameById.get(l.actor_user_id) || `${l.actor_user_id.slice(0, 8)}…` : "System / Service"}
                  </td>
                  <td className="max-w-xs px-4 py-3">
                    {l.details && Object.keys(l.details).length > 0 ? (
                      <code className="block truncate font-mono text-[11px] text-brand-muted" title={JSON.stringify(l.details)}>
                        {JSON.stringify(l.details)}
                      </code>
                    ) : (
                      <span className="text-brand-muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
