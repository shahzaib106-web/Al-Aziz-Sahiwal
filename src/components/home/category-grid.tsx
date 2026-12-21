import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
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
      className="bg-white py-14 sm:py-20"
    >
      <div className="mx-auto max-w-site px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeading
            align="left"
            eyebrow="Menu Categories"
            eyebrowUr="مینو کیٹیگریز"
            title="Choose What You're Craving"
            subtitle="Jump straight to a category on our Menu page, or open the full menu with every real price."
          />
          <Link
            href="/menu"
            data-testid="home-full-menu-cta"
            className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 self-start rounded-full bg-brand-red px-6 text-sm font-bold text-white shadow-sm transition hover:bg-brand-red-dark lg:self-auto"
          >
            Full Menu ({items.length} Dishes) <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-3">
          {activeCategories.map((cat) => {
            const catItems = items.filter((i) => i.categorySlug === cat.slug);
            const thumb = catItems[0]?.imageUrl || "/images/dishes/desi-karahi.webp";
            return (
              <Link
                key={cat.id}
                href={`/menu?category=${cat.slug}`}
                data-testid={`home-category-${cat.slug}`}
                className="group flex items-center gap-4 rounded-2xl border border-brand-line bg-brand-cream/60 p-3.5 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-red hover:bg-brand-cream sm:p-4"
              >
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#f8efe2] sm:h-24 sm:w-24">
                  <Image
                    src={thumb}
                    alt={cat.nameEn}
                    fill
                    sizes="96px"
                    className="object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-serif text-lg font-semibold leading-snug text-brand-ink group-hover:text-brand-red sm:text-xl">
                      {cat.nameEn}
                    </h3>
                    <ArrowUpRight
                      className="mt-0.5 h-4 w-4 shrink-0 text-brand-muted transition group-hover:text-brand-red"
                      aria-hidden="true"
                    />
                  </div>
                  <p dir="rtl" lang="ur" className="font-urdu text-base leading-relaxed text-brand-red-deep">
                    {cat.nameUr}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-brand-muted">{catItems.length} dishes</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
