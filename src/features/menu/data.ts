import type { SupabaseClient } from "@supabase/supabase-js";
import { createPublicReadClient } from "@/lib/supabase/server";
import { DEFAULT_SETTINGS } from "@/lib/constants/brand";
import { resolveImageUrl } from "@/lib/utils";
import { getAvailablePrices, portionOrder } from "@/lib/pricing/pricing";
import seedJson from "@/data/seed-menu.json";
import type {
  MenuCategory,
  MenuItem,
  MenuOption,
  MenuPrice,
  PublicMenuData,
  RestaurantSettings
} from "@/types/menu";

export function mapSettings(row: Record<string, unknown> | null | undefined): RestaurantSettings {
  if (!row) {
    return {
      id: "default",
      restaurantNameUr: DEFAULT_SETTINGS.restaurant_name_ur,
      phonePrimary: DEFAULT_SETTINGS.phone_primary,
      phoneSecondary: DEFAULT_SETTINGS.phone_secondary,
      whatsappNumber: DEFAULT_SETTINGS.whatsapp_number,
      address: DEFAULT_SETTINGS.address,
      openingHours: DEFAULT_SETTINGS.opening_hours,
      deliveryEnabled: DEFAULT_SETTINGS.delivery_enabled,
      deliveryFeePkr: DEFAULT_SETTINGS.delivery_fee_pkr,
      minimumOrderPkr: DEFAULT_SETTINGS.minimum_order_pkr
    };
  }
  return {
    id: String(row.id ?? "settings"),
    restaurantNameUr: String(row.restaurant_name_ur || DEFAULT_SETTINGS.restaurant_name_ur),
    phonePrimary: String(row.phone_primary || DEFAULT_SETTINGS.phone_primary),
    phoneSecondary: row.phone_secondary ? String(row.phone_secondary) : DEFAULT_SETTINGS.phone_secondary,
    whatsappNumber: String(row.whatsapp_number || DEFAULT_SETTINGS.whatsapp_number),
    address: String(row.address || DEFAULT_SETTINGS.address),
    openingHours: String(row.opening_hours || DEFAULT_SETTINGS.opening_hours),
    deliveryEnabled: row.delivery_enabled !== false,
    deliveryFeePkr:
      row.delivery_fee_pkr === null || row.delivery_fee_pkr === undefined
        ? null
        : Number(row.delivery_fee_pkr),
    minimumOrderPkr: Number(row.minimum_order_pkr ?? 0)
  };
}

export function getLocalFallbackMenu(): PublicMenuData {
  return seedJson as PublicMenuData;
}

/**
 * Loads the public menu from Supabase (active categories, available dishes,
 * available prices, active options, public restaurant settings).
 * Source of truth is always Supabase; local seed data is used only as a safety
 * fallback if the database is unreachable on initial cold render.
 */
export async function getPublicMenu(): Promise<PublicMenuData> {
  try {
    const supabase = await createPublicReadClient();
    const [catsRes, itemsRes, pricesRes, optsRes, settingsRes] = await Promise.all([
      supabase
        .from("menu_categories")
        .select("id, name_en, name_ur, slug, description, sort_order, is_active")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("menu_items")
        .select(
          "id, category_id, name_en, name_ur, description, image_path, is_available, is_featured, sort_order, badge, menu_categories!inner(slug, name_en, is_active)"
        )
        .eq("is_available", true)
        .eq("menu_categories.is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("menu_item_prices")
        .select("id, menu_item_id, portion, price_pkr, is_available")
        .eq("is_available", true),
      supabase
        .from("menu_item_options")
        .select("id, menu_item_id, option_group, option_name, price_delta_pkr, is_required, is_active")
        .eq("is_active", true),
      supabase.from("restaurant_settings").select("*").order("created_at", { ascending: true }).limit(1).maybeSingle()
    ]);

    if (catsRes.error || itemsRes.error || pricesRes.error || settingsRes.error) {
      throw new Error(
        catsRes.error?.message ||
          itemsRes.error?.message ||
          pricesRes.error?.message ||
          settingsRes.error?.message ||
          "Supabase menu fetch failed"
      );
    }

    const categories: MenuCategory[] = (catsRes.data || []).map((c: Record<string, unknown>) => ({
      id: String(c.id),
      nameEn: String(c.name_en),
      nameUr: String(c.name_ur),
      slug: String(c.slug),
      description: String(c.description || ""),
      sortOrder: Number(c.sort_order || 0),
      isActive: Boolean(c.is_active)
    }));

    const activeCatIds = new Set(categories.map((c) => c.id));

    const pricesByItem = new Map<string, MenuPrice[]>();
    for (const p of pricesRes.data || []) {
      const key = String(p.menu_item_id);
      const arr = pricesByItem.get(key) || [];
      arr.push({
        id: String(p.id),
        portion: p.portion as MenuPrice["portion"],
        pricePkr: Number(p.price_pkr),
        isAvailable: Boolean(p.is_available)
      });
      pricesByItem.set(key, arr);
    }

    const optsByItem = new Map<string, MenuOption[]>();
    for (const o of optsRes.data || []) {
      const key = String(o.menu_item_id);
      const arr = optsByItem.get(key) || [];
      arr.push({
        id: String(o.id),
        optionGroup: String(o.option_group),
        optionName: String(o.option_name),
        priceDeltaPkr: Number(o.price_delta_pkr || 0),
        isRequired: Boolean(o.is_required),
        isActive: Boolean(o.is_active)
      });
      optsByItem.set(key, arr);
    }

    const items: MenuItem[] = [];
    for (const raw of itemsRes.data || []) {
      const r = raw as Record<string, unknown>;
      const catId = String(r.category_id);
      if (!activeCatIds.has(catId)) continue;
      const rel = r.menu_categories as { slug?: string; name_en?: string } | null;
      const priceList = (pricesByItem.get(String(r.id)) || [])
        .filter((p) => p.isAvailable && p.pricePkr > 0)
        .sort((a, b) => portionOrder(a.portion) - portionOrder(b.portion));
      if (priceList.length === 0) continue; // Never show dishes without a real price
      items.push({
        id: String(r.id),
        categoryId: catId,
        categorySlug: rel?.slug || "",
        categoryNameEn: rel?.name_en || "",
        nameEn: String(r.name_en),
        nameUr: String(r.name_ur),
        description: String(r.description || ""),
        imagePath: String(r.image_path),
        imageUrl: resolveImageUrl(String(r.image_path)),
        isAvailable: Boolean(r.is_available),
        isFeatured: Boolean(r.is_featured),
        sortOrder: Number(r.sort_order || 0),
        badge: r.badge ? String(r.badge) : null,
        prices: priceList,
        options: optsByItem.get(String(r.id)) || []
      });
    }

    return { categories, items, settings: mapSettings(settingsRes.data) };
  } catch {
    return getLocalFallbackMenu();
  }
}

/**
 * Admin menu loader — uses the caller's Supabase client so RLS applies (admins see
 * unavailable items & disabled portions too).
 */
export async function getAdminMenu(supabase: SupabaseClient<any, string, string>) {
  const [cats, items, prices, opts, settings] = await Promise.all([
    supabase.from("menu_categories").select("*").order("sort_order", { ascending: true }),
    supabase.from("menu_items").select("*").order("sort_order", { ascending: true }),
    supabase.from("menu_item_prices").select("*"),
    supabase.from("menu_item_options").select("*"),
    supabase.from("restaurant_settings").select("*").order("created_at", { ascending: true }).limit(1).maybeSingle()
  ]);
  return {
    categories: cats.data || [],
    items: items.data || [],
    prices: prices.data || [],
    options: opts.data || [],
    settings: settings.data || null,
    error: cats.error || items.error || prices.error || settings.error
  };
}

export { getAvailablePrices };
