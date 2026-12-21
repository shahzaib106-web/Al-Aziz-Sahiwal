import { DEFAULT_SETTINGS } from "@/lib/constants/brand";

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

/**
 * Normalizes Pakistani mobile numbers to local 03XXXXXXXXX form.
 * Accepts 0319-6526413, +92 319 6526413, 923196526413, 00923196526413.
 */
export function normalizePakistaniPhone(raw: string): string {
  const cleaned = raw.trim().replace(/[\s\-().]/g, "");
  if (cleaned.startsWith("+92")) return `0${cleaned.slice(3).replace(/\D/g, "")}`;
  if (cleaned.startsWith("0092")) return `0${cleaned.slice(4).replace(/\D/g, "")}`;
  if (cleaned.startsWith("92") && cleaned.replace(/\D/g, "").length === 12) {
    return `0${cleaned.slice(2).replace(/\D/g, "")}`;
  }
  return cleaned.replace(/\D/g, "");
}

export function isValidPakistaniMobile(raw: string): boolean {
  return /^03[0-9]{9}$/.test(normalizePakistaniPhone(raw));
}

export function displayPhone(raw: string): string {
  const digits = normalizePakistaniPhone(raw);
  if (/^03\d{9}$/.test(digits)) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return raw;
}

export function telHref(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) return `tel:+92${digits.slice(1)}`;
  if (digits.startsWith("92")) return `tel:+${digits}`;
  return `tel:${phone}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s-]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

export function getDbSchema(): string {
  const raw =
    (typeof process !== "undefined" && process.env?.NEXT_PUBLIC_SUPABASE_DB_SCHEMA) ||
    "public";
  return /^[a-z_][a-z0-9_]*$/.test(raw) ? raw : "public";
}

export function getSupabasePublicEnv(): {
  url: string;
  anonKey: string;
  isConfigured: boolean;
} {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  const isConfigured =
    /^https?:\/\//.test(url) &&
    url.includes("supabase") &&
    anonKey.length > 20;
  return { url, anonKey, isConfigured };
}

export function getDefaultWhatsAppNumber(): string {
  const n = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "923196526413").replace(
    /\D/g,
    ""
  );
  return n || DEFAULT_SETTINGS.whatsapp_number;
}

export function getPakistanHour(date = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    hour: "numeric",
    minute: "numeric",
    hour12: false
  }).formatToParts(date);
  const hour = Number(parts.find((p) => p.type === "hour")?.value || 0);
  const minute = Number(parts.find((p) => p.type === "minute")?.value || 0);
  return hour + minute / 60;
}

export function isRestaurantOpen(date = new Date()): boolean {
  const h = getPakistanHour(date);
  return h >= 12 && h < 24;
}

/**
 * Converts a DB image_path or storage object path into a displayable image URL.
 * Local paths start with "/" and external/storage public URLs start with "https://".
 */
export function resolveImageUrl(
  imagePath: string | null | undefined,
  fallback = "/images/dishes/desi-karahi.webp"
): string {
  if (!imagePath) return fallback;
  if (imagePath.startsWith("/") || imagePath.startsWith("https://")) {
    return imagePath;
  }
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
  if (url) {
    return `${url}/storage/v1/object/public/menu-images/${imagePath}`;
  }
  return fallback;
}
