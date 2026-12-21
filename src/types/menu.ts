import type { Portion } from "@/lib/pricing/pricing";

export type { Portion };

export interface MenuPrice {
  id?: string;
  portion: Portion;
  pricePkr: number;
  isAvailable: boolean;
}

export interface MenuOption {
  id: string;
  optionGroup: string;
  optionName: string;
  priceDeltaPkr: number;
  isRequired: boolean;
  isActive: boolean;
}

export interface MenuCategory {
  id: string;
  nameEn: string;
  nameUr: string;
  slug: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  categorySlug?: string;
  categoryNameEn?: string;
  nameEn: string;
  nameUr: string;
  description: string;
  imagePath: string;
  imageUrl: string;
  isAvailable: boolean;
  isFeatured: boolean;
  sortOrder: number;
  badge: string | null;
  prices: MenuPrice[];
  options: MenuOption[];
}

export interface RestaurantSettings {
  id: string;
  restaurantNameUr: string;
  phonePrimary: string;
  phoneSecondary: string | null;
  whatsappNumber: string;
  address: string;
  openingHours: string;
  deliveryEnabled: boolean;
  deliveryFeePkr: number | null;
  minimumOrderPkr: number;
}

export interface PublicMenuData {
  categories: MenuCategory[];
  items: MenuItem[];
  settings: RestaurantSettings;
}
