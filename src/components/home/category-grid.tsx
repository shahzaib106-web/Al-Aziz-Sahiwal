import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { MenuCategory, MenuItem } from "@/types/menu";
import { SectionHeading } from "@/components/ui/section-heading";
import { Reveal } from "@/components/ui/scroll-reveal";

// Hand-picked representative photos of real items inside each category so all 9 cards look distinct
// (previously Chicken Items shared the exact desi-karahi image and several tiles looked identical).
const CATEGORY_THUMBS: Record<string, string> = {
  desi: "/images/dishes/desi-karahi.webp",
  mutton: "/images/dishes/mutton-rosh.webp",
  chicken: "/images/dishes/chicken-jalfrezi.webp",
  beef: "/images/dishes/beef-karahi.webp",
  bbq: "/images/dishes/boti-platter.webp",
  special: "/images/dishes/crispy-chicken-pieces.webp",
  rice: "/images/dishes/biryani-photo.webp",
  tandoor: "/images/dishes/naan-photo.webp",
  drinks: "/images/dishes/fresh-lime.webp"
};

export function CategoryGridSection({
  categories,
  items
}: {
  categories: MenuCategory[];
  items: MenuItem[];
}) {
  const activeCategories = [...categories]
    .filter((c) => c.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <section
      id="menu-categories"
      data-testid="menu-categories-section"
      className="bg-white py-6 sm:py-8"
    >
      <div className="mx-auto max-w-site px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionHeading
            align="left"
            compact
            eyebrow="Menu Categories"
            eyebrowUr="مینو"
            title="Choose What You're Craving"
          />
          <Link
            href="/menu"
            data-testid="home-full-menu-cta"
            className="btn-3d-red inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-brand-red px-4 text-xs font-bold text-white hover:bg-brand-red-dark sm:text-sm"
          >
            Full Menu ({items.length}) <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
          {activeCategories.map((cat, idx) => {
            const catItems = items.filter((i) => i.categorySlug === cat.slug);
            const thumb = CATEGORY_THUMBS[cat.slug] || catItems[0]?.imageUrl || "/images/dishes/desi-karahi.webp";
            return (
              <Reveal key={cat.id} className="min-w-0 h-full" variant="up" delay={Math.min(idx, 8) * 0.05}>
                <Link
                                key={cat.id}
                                href={`/menu?category=${cat.slug}`}
                                data-testid={`home-category-${cat.slug}`}
                                className="tile-3d-cream group flex h-full min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl p-2.5 text-center hover:border-brand-red sm:flex-row sm:justify-start sm:gap-3 sm:text-left"
                              >
                                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-white ring-1 ring-brand-line sm:h-14 sm:w-14">
                                  <Image
                                    src={thumb}
                                    alt={cat.nameEn}
                                    fill
                                    sizes="56px"
                                    className="object-cover transition duration-300 group-hover:scale-105"
                                  />
                                </div>
                                <div className="w-full min-w-0">
                                  <h3 className="font-sans text-xs font-bold leading-tight text-brand-ink group-hover:text-brand-red sm:text-sm">
                                    {cat.nameEn}
                                  </h3>
                                  <p dir="rtl" lang="ur" className="mt-0.5 hidden text-left font-urdu text-xs text-brand-red-deep sm:block">
                                    {cat.nameUr}
                                  </p>
                                  <p className="mt-0.5 text-[10px] font-semibold text-brand-muted">
                                    {catItems.length} dishes
                                  </p>
                                </div>
                              </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
