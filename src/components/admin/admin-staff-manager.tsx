"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, UserPlus, UserX } from "lucide-react";
import { staffInputSchema } from "@/lib/validations/schemas";
import {
  createStaffAccountAction,
  removeStaffAccessAction,
  updateStaffRoleAction
} from "@/features/admin/actions";
import type { UserRole } from "@/types/database.types";

interface StaffEntry {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

interface AdminStaffManagerProps {
  staff: StaffEntry[];
  currentUserId: string;
  schemaName: string;
}

export function AdminStaffManager({ staff, currentUserId, schemaName }: AdminStaffManagerProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("staff");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = staffInputSchema.safeParse({ fullName, email, password, role });
    if (!parsed.success) {
      setFeedback({ ok: false, text: parsed.error.issues[0]?.message || "Please check the staff details." });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const res = await createStaffAccountAction(parsed.data);
      if (res.ok) {
        setFullName("");
        setEmail("");
        setPassword("");
        setRole("staff");
        setFeedback({ ok: true, text: "Staff account created successfully." });
        router.refresh();
      } else {
        setFeedback({ ok: false, text: res.error || "Could not create staff account." });
      }
    } catch {
      setFeedback({ ok: false, text: "Could not create staff account due to a network error." });
    } finally {
      setBusy(false);
    }
  };

  const handleRoleChange = async (userId: string, nextRole: UserRole, prevRole: UserRole, el: HTMLSelectElement) => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await updateStaffRoleAction(userId, nextRole);
      if (res.ok) {
        setFeedback({
          ok: true,
          text: nextRole === "admin" ? "Role updated to Administrator." : "Role updated to Staff."
        });
        router.refresh();
      } else {
        el.value = prevRole;
        setFeedback({ ok: false, text: res.error || "Could not update role." });
      }
    } catch {
      el.value = prevRole;
      setFeedback({ ok: false, text: "Network error while updating role." });
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveAccess = async (userId: string) => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await removeStaffAccessAction(userId);
      if (res.ok) {
        setConfirmRemoveId(null);
        setFeedback({
          ok: true,
          text: "Staff access removed from this restaurant. Shared Auth identity was left untouched."
        });
        router.refresh();
      } else {
        setFeedback({ ok: false, text: res.error || "Could not remove staff access." });
      }
    } catch {
      setFeedback({ ok: false, text: "Network error while removing staff access." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-brand-ink">Staff &amp; Roles</h1>
        <p className="mt-1 max-w-3xl text-sm text-brand-muted">
          Manage administrators (full menu, price, settings, staff and audit-log access) and kitchen/order staff (orders and non-cancel status updates only).
        </p>
      </div>

      <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs leading-relaxed text-amber-950">
        <strong>Isolation guarantee:</strong> This list shows ONLY accounts whose IDs exist in the restaurant database schema{" "}
        <code className="font-bold">{schemaName}.profiles</code> ({staff.length} account{staff.length === 1 ? "" : "s"}). Users from any shared POS app in Supabase Auth are never listed here. Removing access deletes only the row from{" "}
        <code className="font-bold">{schemaName}.profiles</code> (immediately revoking restaurant panel permissions via RLS) and never deletes or alters shared Supabase Auth users. A database trigger blocks demoting or removing the last administrator.
      </div>

      <div className="rounded-2xl border border-brand-line bg-white p-5 shadow-sm sm:p-6">
        <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-brand-ink">
          <UserPlus className="h-5 w-5 text-brand-red" /> Create New Staff or Admin Account
        </h2>
        <form onSubmit={handleCreate} className="mt-4 space-y-4" data-testid="staff-create-form">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-xs font-bold text-brand-ink">
              Full name
              <input
                type="text"
                data-testid="staff-full-name-input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Ahmed Khan"
                autoComplete="off"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-line bg-brand-cream/50 px-3 text-sm font-medium text-brand-ink"
              />
            </label>
            <label className="block text-xs font-bold text-brand-ink">
              Email address
              <input
                type="email"
                data-testid="staff-email-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@example.com"
                autoComplete="off"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-line bg-brand-cream/50 px-3 text-sm font-medium text-brand-ink"
              />
            </label>
            <label className="block text-xs font-bold text-brand-ink">
              Password (min 8 chars)
              <input
                type="password"
                data-testid="staff-password-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Choose a strong password"
                autoComplete="new-password"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-line bg-brand-cream/50 px-3 text-sm font-medium text-brand-ink"
              />
            </label>
            <label className="block text-xs font-bold text-brand-ink">
              Role
              <select
                data-testid="staff-role-input"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-line bg-white px-3 text-sm font-semibold text-brand-ink"
              >
                <option value="staff">Staff — Orders &amp; statuses only</option>
                <option value="admin">Administrator — Full access</option>
              </select>
            </label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p
              role="status"
              aria-live="polite"
              data-testid="staff-feedback"
              className={`text-xs font-semibold ${feedback ? (feedback.ok ? "text-green-700" : "text-brand-red") : "sr-only"}`}
            >
              {feedback ? feedback.text : ""}
            </p>
            <button
              type="submit"
              data-testid="save-staff-button"
              disabled={busy}
              className="min-h-[44px] rounded-xl bg-brand-red px-6 text-xs font-bold text-white transition hover:bg-brand-red-dark disabled:opacity-50"
            >
              {busy ? "Working..." : "Create Account"}
            </button>
          </div>
        </form>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-brand-line bg-white shadow-sm" data-testid="staff-table-card">
        <table className="min-w-full divide-y divide-brand-line text-left text-sm" data-testid="staff-table">
          <thead className="bg-brand-cream text-xs uppercase tracking-wider text-brand-muted">
            <tr>
              <th className="px-4 py-3.5 font-bold">Team Member</th>
              <th className="px-4 py-3.5 font-bold">Role</th>
              <th className="px-4 py-3.5 font-bold">Permissions</th>
              <th className="px-4 py-3.5 font-bold text-right">Access</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-line">
            {staff.map((s) => (
              <tr key={s.id} data-testid={`staff-row-${s.id}`}>
                <td className="px-4 py-3">
                  <p className="font-bold text-brand-ink">
                    {s.fullName}
                    {s.id === currentUserId ? (
                      <span className="ml-2 rounded-full bg-brand-cream px-2 py-0.5 text-[11px] font-semibold text-brand-red">You</span>
                    ) : null}
                  </p>
                  <p className="text-xs text-brand-muted">{s.email || `ID: ${s.id.slice(0, 8)}…`}</p>
                </td>
                <td className="px-4 py-3">
                  <label className="sr-only" htmlFor={`role-${s.id}`}>Role for {s.fullName}</label>
                  <select
                    id={`role-${s.id}`}
                    key={`${s.id}:${s.role}`}
                    defaultValue={s.role}
                    data-testid={`staff-role-select-${s.id}`}
                    disabled={busy}
                    onChange={(e) => handleRoleChange(s.id, e.target.value as UserRole, s.role, e.currentTarget)}
                    className="min-h-[44px] rounded-xl border border-brand-line bg-white px-3 text-xs font-bold text-brand-ink disabled:opacity-50"
                  >
                    <option value="staff">Staff</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
                <td className="px-4 py-3 text-xs text-brand-muted">
                  {s.role === "admin" ? (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-brand-red-dark">
                      <ShieldCheck className="h-4 w-4" /> Menu, prices, options, categories, settings, staff &amp; audit logs
                    </span>
                  ) : (
                    "View orders & update operational statuses (no cancel, no menu/price edits)"
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  {s.id === currentUserId ? (
                    <span className="text-xs font-semibold text-brand-muted">Current session</span>
                  ) : confirmRemoveId === s.id ? (
                    <div className="inline-flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        data-testid={`confirm-remove-staff-${s.id}`}
                        disabled={busy}
                        onClick={() => handleRemoveAccess(s.id)}
                        className="min-h-[44px] rounded-xl bg-brand-red px-3 text-xs font-bold text-white disabled:opacity-50"
                      >
                        Confirm Remove Access
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRemoveId(null)}
                        className="min-h-[44px] rounded-xl border border-brand-line px-3 text-xs font-semibold text-brand-muted"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      data-testid={`remove-staff-${s.id}`}
                      disabled={busy}
                      onClick={() => {
                        setConfirmRemoveId(s.id);
                        setFeedback(null);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-brand-red/30 px-3 text-xs font-bold text-brand-red transition hover:bg-brand-red hover:text-white disabled:opacity-50"
                    >
                      <UserX className="h-3.5 w-3.5" /> Remove Access
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
