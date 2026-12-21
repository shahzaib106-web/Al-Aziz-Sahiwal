"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import TextField from "@mui/material/TextField";
import { Eye, RefreshCw, X } from "lucide-react";
import { ORDER_STATUSES, ORDER_STATUS_LABELS } from "@/lib/constants/brand";
import { formatPkr, portionLabel } from "@/lib/pricing/pricing";
import { updateOrderStatusAction } from "@/features/admin/actions";
import { useModalA11y } from "@/components/ui/use-dialog-a11y";
import type { OrderItemRow, OrderRow, OrderStatusDb } from "@/types/database.types";

interface AdminOrder extends OrderRow {
  order_items?: OrderItemRow[] | null;
}

interface AdminOrdersManagerProps {
  initialOrders: AdminOrder[];
  role: "admin" | "staff";
  userId: string;
}

export function AdminOrdersManager({ initialOrders, role, userId }: AdminOrdersManagerProps) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [pendingStatus, setPendingStatus] = useState<OrderStatusDb>("pending");
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const modalRef = useRef<HTMLDivElement>(null);

  useModalA11y(Boolean(selectedOrder), () => setSelectedOrder(null), modalRef);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialOrders.filter((o) => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.order_number.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_phone.toLowerCase().includes(q)
      );
    });
  }, [initialOrders, statusFilter, search]);

  const availableStatuses =
    role === "admin" ? ORDER_STATUSES : ORDER_STATUSES.filter((s) => s !== "cancelled");

  const openOrder = (order: AdminOrder) => {
    setSelectedOrder(order);
    setPendingStatus(order.status as OrderStatusDb);
    setFeedback(null);
  };

  const handleStatusUpdate = () => {
    if (!selectedOrder) return;
    startTransition(async () => {
      const res = await updateOrderStatusAction(selectedOrder.id, pendingStatus);
      if (res.ok) {
        setFeedback({ ok: true, message: `Order ${selectedOrder.order_number} updated to ${ORDER_STATUS_LABELS[pendingStatus]}.` });
        setSelectedOrder(null);
        router.refresh();
      } else {
        setFeedback({ ok: false, message: res.error || "Could not update status." });
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-brand-ink">Orders Management</h1>
          <p className="mt-1 text-sm text-brand-muted">
            {role === "admin"
              ? "View every customer order and update its status across all seven stages."
              : "Update kitchen and delivery statuses for unassigned or self-assigned orders. Only admins can cancel orders."}
          </p>
        </div>
        <Button
          variant="outlined"
          onClick={() => router.refresh()}
          startIcon={<RefreshCw className="h-4 w-4" />}
          sx={{ borderRadius: "9999px", textTransform: "none", fontWeight: 700 }}
        >
          Refresh Orders
        </Button>
      </div>

      <div className="rounded-2xl border border-brand-line bg-white p-4 sm:p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter orders by status">
            {["all", ...ORDER_STATUSES].map((st) => (
              <button
                key={st}
                type="button"
                data-testid={`filter-order-status-${st}`}
                aria-pressed={statusFilter === st}
                onClick={() => setStatusFilter(st)}
                className={`min-h-[38px] rounded-full px-3 text-xs font-bold transition ${
                  statusFilter === st
                    ? "bg-brand-red text-white"
                    : "bg-brand-cream text-brand-ink hover:bg-brand-sand"
                }`}
              >
                {st === "all" ? `All (${initialOrders.length})` : ORDER_STATUS_LABELS[st]}
              </button>
            ))}
          </div>
          <TextField
            size="small"
            label="Search reference, name or phone"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            inputProps={{ "data-testid": "orders-search-input" }}
            sx={{ minWidth: { xs: "100%", md: 280 } }}
          />
        </div>

        <p className="mt-4 text-xs font-semibold text-brand-muted" data-testid="orders-count-label">
          Showing {filtered.length} order{filtered.length === 1 ? "" : "s"}
        </p>

        {filtered.length === 0 ? (
          <div data-testid="orders-empty-state" className="mt-6 rounded-xl bg-brand-cream p-10 text-center text-sm text-brand-muted">
            {initialOrders.length === 0
              ? "No orders have been placed yet. New online orders will appear here once saved."
              : "No orders match the current filter."}
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead>
                <tr className="border-b border-brand-line text-xs uppercase tracking-wider text-brand-muted">
                  <th className="py-3 pr-3">Reference</th>
                  <th className="py-3 pr-3">Customer</th>
                  <th className="py-3 pr-3">Type</th>
                  <th className="py-3 pr-3">Total</th>
                  <th className="py-3 pr-3">Status</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-line" data-testid="orders-table-body">
                {filtered.map((o) => (
                  <tr key={o.id} data-testid={`order-row-${o.order_number}`}>
                    <td className="py-3 pr-3">
                      <span className="font-bold text-brand-red">{o.order_number}</span>
                      <span className="block text-xs text-brand-muted">
                        {new Date(o.created_at).toLocaleString("en-PK", { timeZone: "Asia/Karachi" })}
                      </span>
                    </td>
                    <td className="py-3 pr-3">
                      <span className="font-semibold">{o.customer_name}</span>
                      <span className="block text-xs text-brand-muted">{o.customer_phone}</span>
                    </td>
                    <td className="py-3 pr-3 capitalize">{o.order_type.replace("_", " ")}</td>
                    <td className="py-3 pr-3 font-bold">{formatPkr(o.total_pkr)}</td>
                    <td className="py-3 pr-3">
                      <Chip
                        label={ORDER_STATUS_LABELS[o.status] || o.status}
                        size="small"
                        color={
                          o.status === "completed"
                            ? "success"
                            : o.status === "cancelled"
                              ? "error"
                              : o.status === "pending"
                                ? "warning"
                                : "default"
                        }
                      />
                    </td>
                    <td className="py-3 text-right">
                      <Button
                        size="small"
                        variant="contained"
                        startIcon={<Eye className="h-3.5 w-3.5" />}
                        onClick={() => openOrder(o)}
                        data-testid={`view-order-${o.order_number}`}
                        sx={{
                          backgroundColor: "#d9141d",
                          borderRadius: "9999px",
                          textTransform: "none",
                          "&:hover": { backgroundColor: "#b30f17" }
                        }}
                      >
                        Details
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {feedback ? (
        <div
          role="status"
          data-testid="order-action-feedback"
          className={`fixed bottom-5 right-5 z-50 rounded-xl px-5 py-3 text-sm font-bold shadow-xl ${
            feedback.ok ? "bg-green-600 text-white" : "bg-brand-red text-white"
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      {selectedOrder ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6">
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-detail-title"
            tabIndex={-1}
            data-testid="order-detail-modal"
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl outline-none sm:p-8"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="order-detail-title" className="font-serif text-2xl font-bold text-brand-ink">
                  Order {selectedOrder.order_number}
                </h2>
                <p className="text-xs text-brand-muted">
                  Placed {new Date(selectedOrder.created_at).toLocaleString("en-PK", { timeZone: "Asia/Karachi" })}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close order details"
                onClick={() => setSelectedOrder(null)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand-cream"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid gap-4 rounded-2xl bg-brand-cream p-4 text-sm sm:grid-cols-2">
              <div>
                <p><strong>Name:</strong> {selectedOrder.customer_name}</p>
                <p><strong>Phone:</strong> {selectedOrder.customer_phone}</p>
                <p><strong>Order Type:</strong> {selectedOrder.order_type.replace("_", " ")}</p>
              </div>
              <div>
                {selectedOrder.order_type === "delivery" ? (
                  <>
                    <p><strong>Delivery Address:</strong> {selectedOrder.delivery_address}</p>
                    {selectedOrder.delivery_area ? <p><strong>Area:</strong> {selectedOrder.delivery_area}</p> : null}
                    {selectedOrder.delivery_instructions ? <p><strong>Delivery Notes:</strong> {selectedOrder.delivery_instructions}</p> : null}
                  </>
                ) : null}
                {selectedOrder.customer_notes ? <p><strong>Notes:</strong> {selectedOrder.customer_notes}</p> : null}
              </div>
            </div>

            <ul className="mt-5 divide-y divide-brand-line">
              {(selectedOrder.order_items || []).map((it) => (
                <li key={it.id} className="py-3 text-sm">
                  <div className="flex justify-between font-semibold text-brand-ink">
                    <span>
                      {it.quantity} × {it.item_name_en_snapshot} ({portionLabel(it.portion)})
                    </span>
                    <span>{formatPkr(it.line_total_pkr)}</span>
                  </div>
                  <p className="text-xs text-brand-muted">
                    Unit {formatPkr(it.unit_price_pkr)}
                    {it.special_instructions ? ` · Instructions: ${it.special_instructions}` : ""}
                  </p>
                  {Array.isArray(it.selected_options) && it.selected_options.length > 0 ? (
                    <p className="mt-1 text-xs font-bold text-brand-red-dark">
                      Options:{" "}
                      {it.selected_options
                        .map((o) => (o && typeof o === "object" && "name" in o ? String((o as { name: unknown }).name) : ""))
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>

            <div className="mt-3 flex flex-wrap justify-between gap-3 border-t border-brand-line pt-3 text-sm font-bold">
              <span>Subtotal: {formatPkr(selectedOrder.subtotal_pkr)}</span>
              <span>
                Delivery Fee:{" "}
                {selectedOrder.order_type === "delivery"
                  ? selectedOrder.delivery_fee_pkr === null
                    ? "To be confirmed on WhatsApp"
                    : formatPkr(selectedOrder.delivery_fee_pkr)
                  : formatPkr(0)}
              </span>
              <span className="text-brand-red">Total: {formatPkr(selectedOrder.total_pkr)}</span>
            </div>

            <div className="mt-6 rounded-2xl border border-brand-line p-4">
              <label htmlFor="admin-order-status" className="block text-sm font-bold text-brand-ink">
                Update Order Status
              </label>
              <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                <select
                  id="admin-order-status"
                  data-testid="admin-order-status-select"
                  value={pendingStatus}
                  onChange={(e) => setPendingStatus(e.target.value as OrderStatusDb)}
                  className="min-h-[46px] flex-1 rounded-xl border-2 border-brand-line bg-white px-3 text-sm font-semibold"
                >
                  {availableStatuses.map((s) => (
                    <option key={s} value={s}>
                      {ORDER_STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
                <Button
                  variant="contained"
                  disabled={isPending}
                  onClick={handleStatusUpdate}
                  data-testid="save-order-status-button"
                  sx={{
                    backgroundColor: "#d9141d",
                    borderRadius: "12px",
                    minHeight: 46,
                    px: 3,
                    textTransform: "none",
                    fontWeight: 700,
                    "&:hover": { backgroundColor: "#b30f17" }
                  }}
                >
                  {isPending ? "Saving..." : "Save Status"}
                </Button>
              </div>
              {feedback && !feedback.ok ? (
                <p role="alert" className="mt-2 text-sm font-semibold text-brand-red">{feedback.message}</p>
              ) : null}
              <p className="mt-2 text-xs text-brand-muted">
                {role === "staff"
                  ? "Staff can move orders through kitchen and delivery statuses. Only administrators can cancel."
                  : "Status changes are logged in admin_audit_logs automatically."}
              </p>
              {selectedOrder.assigned_to ? (
                <p className="mt-1 text-xs text-brand-muted">
                  Assigned to: {selectedOrder.assigned_to === userId ? "You" : selectedOrder.assigned_to}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
