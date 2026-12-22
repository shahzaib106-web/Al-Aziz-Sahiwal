import type { Metadata } from "next";
import { getPublicMenu } from "@/features/menu/data";
import { MenuExplorer } from "@/components/menu/menu-explorer";
import { SectionHeading } from "@/components/ui/section-heading";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Complete Menu & Online Ordering",
  description:
    "Explore the complete Al Aziz Restaurant Sahiwal menu — Special Desi Murgh karahis, Special Mutton, Chicken Items, Beef Special, BBQ, Chicken Special, Rice & Soups, Tandoor and Drinks & Dessert.",
  alternates: { canonical: "/menu" },
  openGraph: {
    title: "Complete Menu | Al Aziz Restaurant Sahiwal",
    description: "Browse all dishes with real Half, Full and Single prices from our kitchen.",
    url: "/menu"
  }
};

interface MenuPageProps {
  searchParams: Promise<{ category?: string }>;
}

export default async function MenuPage({ searchParams }: MenuPageProps) {
  const [{ categories, items }, params] = await Promise.all([getPublicMenu(), searchParams]);
  const initialCategory =
    params.category && categories.some((c) => c.slug === params.category) ? params.category : "all";

  return (
    <section className="bg-brand-cream py-6 sm:py-8">
      <div className="mx-auto max-w-site px-4 sm:px-6">
        <SectionHeading
          as="h1"
          compact
          eyebrow="Menu"
          eyebrowUr="العزیز ریسٹورنٹ ساہیوال"
          title="Al Aziz Complete Menu"
          subtitle="All 9 categories, 68 real dishes — real portions and prices only."
        />
        <div className="mt-5">
          <MenuExplorer
            categories={categories}
            items={items}
            initialCategory={initialCategory}
            idPrefix="menu"
          />
        </div>
      </div>
    </section>
  );
}
