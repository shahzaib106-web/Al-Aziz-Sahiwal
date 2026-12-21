import type { Metadata } from "next";
import { getPublicMenu } from "@/features/menu/data";
import { HeroSection } from "@/components/hero/hero-section";
import { SignaturesSection } from "@/components/menu/signatures-section";
import { CategoryGridSection } from "@/components/home/category-grid";
import { HomeCtaBanner } from "@/components/home/home-cta-banner";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "العزیز ریسٹورنٹ ساہیوال | Desi Murgh Karahi, BBQ & Online Ordering",
  description:
    "Al Aziz Restaurant Sahiwal — famous desi murgh karahi, mutton specials, charcoal BBQ, biryani and tandoor breads on Multan Road, Sahiwal. Browse the full menu on the Menu page.",
  alternates: { canonical: "/" }
};

export default async function HomePage() {
  const { categories, items } = await getPublicMenu();

  return (
    <>
      <HeroSection items={items} />
      <CategoryGridSection categories={categories} items={items} />
      <SignaturesSection items={items} allCategories={categories} />
      <HomeCtaBanner />
    </>
  );
}
