import type { OrderStatusDb } from "@/types/database.types";

export const CUSTOMER_ORDER_STATUSES: OrderStatusDb[] = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "out_for_delivery",
  "completed",
  "cancelled"
];

/**
 * Staff may move orders through operational statuses, never cancel them,
 * and never touch customer details or prices (enforced in DB trigger too).
 */
export function canStaffTransition(current: string, next: OrderStatusDb): boolean {
  if (next === "cancelled") return false;
  if (current === "completed" || current === "cancelled") return false;
  return CUSTOMER_ORDER_STATUSES.includes(next);
}

export function formatOrderTypeLabel(type: string): string {
  switch (type) {
    case "delivery":
      return "Home Delivery";
    case "takeaway":
      return "Takeaway";
    case "dine_in":
      return "Dine In";
    default:
      return type;
  }
}
