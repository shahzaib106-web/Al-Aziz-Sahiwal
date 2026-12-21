import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { getSiteUrl } from "@/lib/seo";
import { BRAND } from "@/lib/constants/brand";
import "./globals.css";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${BRAND.nameUr} | Al Aziz Restaurant Sahiwal`,
    template: `%s | Al Aziz Restaurant Sahiwal`
  },
  description:
    "Al Aziz Restaurant Sahiwal (العزیز ریسٹورنٹ ساہیوال) — famous desi murgh karahi, charcoal BBQ, mutton specialities and fresh tandoor breads on Multan Road. Order online for delivery or takeaway.",
  keywords: [
    "Al Aziz Restaurant Sahiwal",
    "العزیز ریسٹورنٹ ساہیوال",
    "desi murgh karahi Sahiwal",
    "Al Aziz Hotel Multan Road",
    "BBQ Sahiwal"
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_PK",
    siteName: "Al Aziz Restaurant Sahiwal",
    title: `${BRAND.nameUr} | Al Aziz Restaurant Sahiwal`,
    description:
      "Famous desi murgh karahi, BBQ and tandoor breads on Multan Road, Sahiwal. Order online.",
    url: siteUrl,
    images: [
      {
        url: "/images/restaurant/family-spread.webp",
        width: 1200,
        height: 800,
        alt: "Al Aziz Restaurant Sahiwal family spread"
      }
    ]
  },
  icons: { icon: "/icons/icon.svg" },
  robots: { index: true, follow: true }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#d9141d"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head />
      <body>{children}</body>
    </html>
  );
}
