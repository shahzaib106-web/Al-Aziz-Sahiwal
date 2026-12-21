import { BRAND } from "@/lib/constants/brand";

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || "https://alazizsahiwal.vercel.app";
  return raw.replace(/\/$/, "");
}

/**
 * Restaurant structured data (schema.org/Restaurant).
 * Deliberately contains NO ratings, reviews or awards.
 */
export function buildRestaurantJsonLd(settings?: {
  phonePrimary?: string;
  openingHours?: string;
}) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: "Al Aziz Restaurant Sahiwal",
    alternateName: [BRAND.nameUr, "Al Aziz Hotel"],
    url: siteUrl,
    logo: `${siteUrl}${BRAND.logoPath}`,
    image: `${siteUrl}/images/restaurant/multan-road-building.jpg`,
    servesCuisine: ["Pakistani", "BBQ", "Desi"],
    priceRange: "Rs 70 – Rs 4300",
    telephone: settings?.phonePrimary || BRAND.phonePrimaryTel,
    address: {
      "@type": "PostalAddress",
      streetAddress: "Near Royal Crystal Marquee, Multan Road",
      addressLocality: "Sahiwal",
      addressRegion: "Punjab",
      addressCountry: "PK"
    },
    hasMap: BRAND.mapsUrl,
    openingHours: settings?.openingHours || "Mo-Su 12:00-24:00"
  };
}
