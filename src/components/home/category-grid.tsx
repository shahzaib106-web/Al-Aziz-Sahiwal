import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { MenuCategory, MenuItem } from "@/types/menu";
import { SectionHeading } from "@/components/ui/section-heading";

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
          {activeCategories.map((cat) => {
            const catItems = items.filter((i) => i.categorySlug === cat.slug);
            const thumb = catItems[0]?.imageUrl || "/images/dishes/desi-karahi.webp";
            return (
              <Link
                key={cat.id}
                href={`/menu?category=${cat.slug}`}
                data-testid={`home-category-${cat.slug}`}
                className="tile-3d-cream group flex min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl p-2 text-center hover:border-brand-red sm:flex-row sm:justify-start sm:gap-3 sm:p-2.5 sm:text-left"
              >
                <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full bg-white ring-1 ring-brand-line sm:h-14 sm:w-14 sm:rounded-lg">
                  <Image
                    src={thumb}
                    alt={cat.nameEn}
                    fill
                    sizes="56px"
                    className="object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="min-w-0 w-full">
                  <h3 className="font-serif text-[11px] font-semibold leading-tight text-brand-ink group-hover:text-brand-red sm:text-sm sm:leading-snug">
                    {cat.nameEn}
                  </h3>
                  <p dir="rtl" lang="ur" className="mt-0.5 hidden font-urdu text-xs leading-snug text-brand-red-deep sm:block">
                    {cat.nameUr}
                  </p>
                  <p className="mt-0.5 hidden text-[10px] font-semibold text-brand-muted sm:block">
                    {catItems.length} dishes
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
