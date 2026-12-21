import type { Portion } from "@/types/menu";

export type OrderType = "delivery" | "takeaway" | "dine_in";

export interface CartOptionSelection {
  id: string;
  group: string;
  name: string;
  priceDeltaPkr: number;
}

export interface CartItem {
  key: string;
  menuItemId: string;
  nameEn: string;
  nameUr: string;
  imageUrl: string;
  portion: Portion;
  unitPricePkr: number;
  quantity: number;
  instructions: string;
  options: CartOptionSelection[];
}

export interface CustomerDraft {
  customerName: string;
  customerPhone: string;
  orderType: OrderType;
  deliveryAddress: string;
  deliveryArea: string;
  deliveryInstructions: string;
  customerNotes: string;
}

export interface ConfirmedOrderItem {
  menuItemId: string;
  nameEn: string;
  nameUr: string;
  portion: Portion;
  unitPricePkr: number;
  quantity: number;
  lineTotalPkr: number;
  specialInstructions: string;
  selectedOptions?: { group: string; name: string }[];
}

export interface ConfirmedOrder {
  orderId: string;
  orderNumber: string;
  orderType: OrderType;
  subtotalPkr: number;
  deliveryFeePkr: number | null;
  totalPkr: number;
  items: ConfirmedOrderItem[];
}
