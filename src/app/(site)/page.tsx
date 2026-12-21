import type { Metadata } from "next";
import { getPublicMenu } from "@/features/menu/data";
import { HeroSection } from "@/components/hero/hero-section";
import { SignaturesSection } from "@/components/menu/signatures-section";
import { CategoryGridSection } from "@/components/home/category-grid";
import { LocationContactSection, OnlineOrderingSection } from "@/components/home/home-sections";
import { TestimonialCarousel } from "@/components/home/testimonial-carousel";
import { PictorialSection } from "@/components/home/pictorial-section";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "العزیز ریسٹورنٹ ساہیوال | Desi Murgh Karahi, BBQ & Online Ordering",
  description:
    "Al Aziz Restaurant Sahiwal — famous desi murgh karahi, mutton specials, charcoal BBQ, biryani and tandoor breads on Multan Road, Sahiwal. Browse the full menu on the Menu page.",
  alternates: { canonical: "/" }
};

export default async function HomePage() {
  const { categories, items, settings } = await getPublicMenu();

  return (
    <>
      <HeroSection items={items} />
      <CategoryGridSection categories={categories} items={items} />
      <SignaturesSection items={items} allCategories={categories} />
      <OnlineOrderingSection compact />
      <PictorialSection />
      <LocationContactSection
        address={settings.address}
        phonePrimary={settings.phonePrimary}
        phoneSecondary={settings.phoneSecondary}
        hours={settings.openingHours}
        whatsapp={settings.whatsappNumber}
      />
      <TestimonialCarousel />
    </>
  );
}
