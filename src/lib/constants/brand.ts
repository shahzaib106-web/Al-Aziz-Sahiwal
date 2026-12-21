export const BRAND = {
  nameUr: "العزیز ریسٹورنٹ ساہیوال",
  nameEn: "Al Aziz Restaurant Sahiwal",
  logoPath: "/brand/al-aziz-urdu-logo.webp",
  logoWidth: 1991,
  logoHeight: 790,
  taglineUr: "لذت، نفاست اور معیار کے ساتھ",
  ribbonUr: "مشہور دیسی مرغ والے",
  whatsappNumber: "923196526413",
  phoneDisplay: "0319-6526413",
  phonePrimaryTel: "+923196526413",
  phoneSecondaryDisplay: "0302-6999154",
  phoneSecondaryTel: "+923026999154",
  address: "Near Royal Crystal Marquee, Multan Road, Sahiwal",
  addressUr: "نزد رائل کرسٹل مارکی، ملتان روڈ ساہیوال",
  openingHours: "Open daily · 12:00 PM – 12:00 AM",
  openHour: 12,
  closeHour: 24,
  colors: {
    red: "#d9141d",
    redDark: "#b30f17",
    redDeep: "#7c070d",
    redInk: "#3b0306",
    yellow: "#ffd60a",
    yellowDeep: "#ffb703",
    cream: "#fff8ee",
    sand: "#f6ead8",
    ink: "#1c0b0c",
    muted: "#6a5650",
    line: "#ecdcc8",
    green: "#1f9d55",
    whatsapp: "#25d366"
  },
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=Al+Aziz+Hotel+Multan+Road+Sahiwal",
  cities: [
    { name: "Burewala", note: "Where the desi murgh karahi began" },
    { name: "Chichawatni", note: "The family grows, the recipe stays" },
    { name: "Sahiwal · Multan Road", note: "Now open: dine in or order home" }
  ]
} as const;

export const DEFAULT_SETTINGS = {
  restaurant_name_ur: BRAND.nameUr,
  phone_primary: BRAND.phonePrimaryTel,
  phone_secondary: BRAND.phoneSecondaryTel,
  whatsapp_number: BRAND.whatsappNumber,
  address: BRAND.address,
  opening_hours: BRAND.openingHours,
  delivery_enabled: true,
  delivery_fee_pkr: null as number | null,
  minimum_order_pkr: 0
};

export const ORDER_STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready: "Ready",
  out_for_delivery: "Out for Delivery",
  completed: "Completed",
  cancelled: "Cancelled"
};

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "out_for_delivery",
  "completed",
  "cancelled"
] as const;

export const ORDER_TYPE_LABELS: Record<string, string> = {
  delivery: "Delivery",
  takeaway: "Takeaway",
  dine_in: "Dine In"
};

export const ORDER_TYPE_UI_LABELS: Record<string, string> = {
  delivery: "Home Delivery",
  takeaway: "Takeaway",
  dine_in: "Dine In"
};

export const PORTION_LABELS: Record<string, string> = {
  half: "Half",
  full: "Full",
  single: "Single"
};
