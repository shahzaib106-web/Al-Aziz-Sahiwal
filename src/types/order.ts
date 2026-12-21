import type {
  OrderItemRow,
  OrderRow,
  OrderStatusDb,
  OrderTypeDb
} from "@/types/database.types";

export type OrderStatus = OrderStatusDb;
export type OrderType = OrderTypeDb;

export interface OrderWithItems extends OrderRow {
  order_items?: OrderItemRow[] | null;
}

export interface SavedOrderResponse {
  order: {
    orderId: string;
    orderNumber: string;
    orderType: OrderType;
    subtotalPkr: number;
    deliveryFeePkr: number | null;
    totalPkr: number;
    items: {
      menuItemId: string;
      nameEn: string;
      nameUr: string;
      portion: "half" | "full" | "single";
      unitPricePkr: number;
      quantity: number;
      lineTotalPkr: number;
      specialInstructions: string;
      selectedOptions?: { id?: string; group: string; name: string; price_delta_pkr?: number }[];
    }[];
  };
  whatsappMessage: string;
  whatsappUrl: string;
}
