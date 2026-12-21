import type { Portion } from "@/lib/pricing/pricing";

export type UserRole = "admin" | "staff";
export type OrderTypeDb = "delivery" | "takeaway" | "dine_in";
export type OrderStatusDb =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "out_for_delivery"
  | "completed"
  | "cancelled";

export interface ProfileRow {
  id: string;
  full_name: string;
  role: UserRole;
  created_at: string;
}

export interface MenuCategoryRow {
  id: string;
  name_en: string;
  name_ur: string;
  slug: string;
  description: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface MenuItemRow {
  id: string;
  category_id: string;
  name_en: string;
  name_ur: string;
  description: string;
  image_path: string;
  is_available: boolean;
  is_featured: boolean;
  sort_order: number;
  badge: string | null;
  created_at: string;
  updated_at: string;
}

export interface MenuItemPriceRow {
  id: string;
  menu_item_id: string;
  portion: Portion;
  price_pkr: number;
  is_available: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface MenuItemOptionRow {
  id: string;
  menu_item_id: string;
  option_group: string;
  option_name: string;
  price_delta_pkr: number;
  is_required: boolean;
  is_active: boolean;
}

export interface RestaurantSettingsRow {
  id: string;
  restaurant_name_ur: string;
  phone_primary: string;
  phone_secondary: string | null;
  whatsapp_number: string;
  address: string;
  opening_hours: string;
  delivery_enabled: boolean;
  delivery_fee_pkr: number | null;
  minimum_order_pkr: number;
}

export interface OrderRow {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  order_type: OrderTypeDb;
  delivery_address: string | null;
  delivery_area: string | null;
  delivery_instructions: string | null;
  customer_notes: string | null;
  subtotal_pkr: number;
  delivery_fee_pkr: number | null;
  total_pkr: number;
  status: OrderStatusDb;
  assigned_to: string | null;
  created_at: string;
  updated_at?: string;
}

export interface OrderItemRow {
  id: string;
  order_id: string;
  menu_item_id: string | null;
  item_name_en_snapshot: string;
  item_name_ur_snapshot: string;
  portion: Portion;
  unit_price_pkr: number;
  quantity: number;
  line_total_pkr: number;
  special_instructions: string;
  selected_options: unknown[];
  created_at?: string;
}

export interface AdminAuditLogRow {
  id: string;
  actor_user_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}
