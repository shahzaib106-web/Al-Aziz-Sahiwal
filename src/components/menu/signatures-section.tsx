"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { MenuCategory, MenuItem } from "@/types/menu";
import { DishCard } from "./dish-card";
import { DishDialog } from "./dish-dialog";
import { SectionHeading } from "@/components/ui/section-heading";
import { Reveal } from "@/components/ui/scroll-reveal";

export function SignaturesSection({
  items,
  allCategories
}: {
  items: MenuItem[];
  allCategories: MenuCategory[];
}) {
  const [activeDish, setActiveDish] = useState<MenuItem | null>(null);
  const featured = items.filter((i) => i.isFeatured);
  const categoriesById = new Map(allCategories.map((c) => [c.id, c]));

  const enriched = featured.map((item) => {
    const cat = categoriesById.get(item.categoryId);
    return cat ? { ...item, categoryNameEn: cat.nameEn, categorySlug: cat.slug } : item;
  });

  return (
    <section id="signature-dishes" className="bg-brand-cream py-7 sm:py-10">
      <div className="mx-auto max-w-site px-4 sm:px-6">
        <SectionHeading
          compact
          eyebrow="Customer Favourites"
          eyebrowUr="ہمارے مشہور کھانے"
          title="Signature Favourites"
          subtitle={`Six favourites from our kitchen — browse all ${items.length} dishes on the Menu page.`}
        />

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {enriched.slice(0, 6).map((item, idx) => (
            <Reveal key={item.id} className="h-full min-w-0" variant="up" delay={(idx % 3) * 0.08}>
              <DishCard item={item} onSelect={setActiveDish} />
            </Reveal>
          ))}
        </div>

        <div className="mt-5 text-center">
          <Link
            href="/menu"
            data-testid="signatures-full-menu-cta"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand-red px-6 text-sm font-bold text-white transition hover:bg-brand-red-dark"
          >
            Explore the Full Menu <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {activeDish ? <DishDialog item={activeDish} onClose={() => setActiveDish(null)} /> : null}
    </section>
  );
}
