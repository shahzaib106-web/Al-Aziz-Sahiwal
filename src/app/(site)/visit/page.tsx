import type { Metadata } from "next";
import Link from "next/link";
import { getPublicMenu } from "@/features/menu/data";
import { LocationContactSection } from "@/components/home/home-sections";
import { SectionHeading } from "@/components/ui/section-heading";
import { Reveal } from "@/components/ui/scroll-reveal";
import { ReviewsSection } from "@/components/home/reviews-section";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Visit Us — Multan Road, Sahiwal",
  description:
    "Visit Al Aziz Restaurant Sahiwal (Al Aziz Hotel) near Royal Crystal Marquee on Multan Road, Sahiwal. Open daily 12:00 PM – 12:00 AM. Call 0319-6526413.",
  alternates: { canonical: "/visit" },
  openGraph: {
    title: "Visit Us on Multan Road, Sahiwal | Al Aziz Restaurant Sahiwal",
    description: "Family dining hall, takeaway and home delivery in Sahiwal. Open daily 12:00 PM – 12:00 AM.",
    url: "/visit"
  }
};

export default async function VisitPage() {
  const { settings } = await getPublicMenu();
  return (
    <>
      <section className="bg-brand-cream pb-0 pt-6 sm:pt-8">
        <div className="mx-auto max-w-site px-4 sm:px-6">
          <SectionHeading
            as="h1"
            compact
            eyebrow="Visit Us"
            eyebrowUr="ہمارا پتہ اور رابطہ"
            title="Visit Al Aziz in Sahiwal"
            subtitle="Find us on Multan Road near Royal Crystal Marquee — family dining hall, takeaway and home delivery across Sahiwal."
          />
        </div>
      </section>
      <LocationContactSection
        address={settings.address}
        phonePrimary={settings.phonePrimary}
        phoneSecondary={settings.phoneSecondary}
        hours={settings.openingHours}
        whatsapp={settings.whatsappNumber}
      />
      <ReviewsSection whatsapp={settings.whatsappNumber} />
      <section className="bg-white py-6 text-center">
        <Reveal variant="up" className="mx-auto max-w-site px-4 sm:px-6">
          <p className="text-sm text-brand-muted">Rather order from home? All 68 real dishes are on our Menu page.</p>
          <Link
            href="/menu"
            className="btn-3d-red mt-4 inline-flex min-h-[44px] items-center rounded-full bg-brand-red px-6 text-sm font-bold text-white hover:bg-brand-red-dark"
          >
            Open Full Menu &amp; Order Online
          </Link>
        </Reveal>
      </section>
    </>
  );
}
