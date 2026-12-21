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
    <section className="bg-brand-cream py-14 sm:py-20">
      <div className="mx-auto max-w-site px-4 sm:px-6">
        <SectionHeading
          eyebrow="Menu"
          eyebrowUr="العزیز ریسٹورنٹ ساہیوال"
          title="Al Aziz Complete Menu"
          subtitle="Choose from our 9 menu categories. Only real portions and prices from our kitchen menu are listed."
        />
        <div className="mt-10">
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
