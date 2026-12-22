"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import type { MenuCategory, MenuItem } from "@/types/menu";
import { DishCard } from "./dish-card";
import { DishDialog } from "./dish-dialog";
import { Reveal } from "@/components/ui/scroll-reveal";
import { cn } from "@/lib/utils";

interface MenuExplorerProps {
  categories: MenuCategory[];
  items: MenuItem[];
  initialCategory?: string;
  idPrefix?: string;
}

export function MenuExplorer({ categories, items, initialCategory = "all", idPrefix = "menu" }: MenuExplorerProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [query, setQuery] = useState("");
  const [activeDish, setActiveDish] = useState<MenuItem | null>(null);

  useEffect(() => {
    setSelectedCategory(initialCategory);
  }, [initialCategory]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const catMatch = selectedCategory === "all" || item.categorySlug === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        item.nameEn.toLowerCase().includes(q) ||
        item.nameUr.includes(query.trim()) ||
        item.description.toLowerCase().includes(q) ||
        (item.categoryNameEn || "").toLowerCase().includes(q)
      );
    });
  }, [items, selectedCategory, query]);

  return (
    <div data-testid={`${idPrefix}-explorer`}>
      <div className="mx-auto mb-6 max-w-xl">
        <label htmlFor={`${idPrefix}-search`} className="sr-only">
          Search dishes by name in English or Urdu
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-brand-muted" />
          <input
            id={`${idPrefix}-search`}
            type="search"
            data-testid="menu-search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search karahi, BBQ, biryani..."
            className="min-h-[44px] w-full rounded-full border-2 border-brand-line bg-white py-3 pl-12 pr-12 text-base text-brand-ink shadow-sm placeholder:text-brand-muted/80 focus:border-brand-red focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery("")}
              className="absolute right-1.5 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-brand-muted hover:bg-brand-cream hover:text-brand-ink"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </div>

      <div
        role="group"
        aria-label="Filter menu by category"
        className="no-scrollbar sticky top-[73px] z-20 -mx-4 mb-4 flex gap-2 overflow-x-auto border-b border-brand-line/70 bg-brand-cream/95 px-4 py-2.5 backdrop-blur-md sm:static sm:mx-0 sm:flex-wrap sm:justify-center sm:gap-2.5 sm:border-b-0 sm:bg-transparent sm:px-0 sm:py-0 sm:backdrop-blur-none"
      >
        <button
          type="button"
          data-testid="category-filter-all"
          aria-pressed={selectedCategory === "all"}
          onClick={() => setSelectedCategory("all")}
          className={cn(
            "min-h-[44px] shrink-0 rounded-full border-2 px-5 text-sm font-bold transition",
            selectedCategory === "all"
              ? "btn-3d-red border-brand-red bg-brand-red text-white"
              : "border-brand-line bg-white text-brand-ink shadow-[0_2px_0_0_#eadbc7] hover:border-brand-red"
          )}
        >
          All Dishes ({items.length})
        </button>
        {categories.map((cat) => {
          const active = selectedCategory === cat.slug;
          const count = items.filter((i) => i.categorySlug === cat.slug).length;
          return (
            <button
              key={cat.id}
              type="button"
              data-testid={`category-filter-${cat.slug}`}
              aria-pressed={active}
              onClick={() => setSelectedCategory(cat.slug)}
              className={cn(
                "min-h-[44px] shrink-0 rounded-full border-2 px-4 text-sm font-bold transition",
                active
                  ? "btn-3d-red border-brand-red bg-brand-red text-white"
                  : "border-brand-line bg-white text-brand-ink shadow-[0_2px_0_0_#eadbc7] hover:border-brand-red"
              )}
            >
              {cat.nameEn} ({count})
            </button>
          );
        })}
      </div>

      <p
        data-testid="menu-results-count"
        aria-live="polite"
        className="mb-4 text-center text-xs font-semibold text-brand-muted sm:text-sm"
      >
        Showing {filteredItems.length} of {items.length} dishes
        {selectedCategory !== "all"
          ? ` in ${categories.find((c) => c.slug === selectedCategory)?.nameEn || selectedCategory}`
          : ""}
      </p>

      {filteredItems.length === 0 ? (
        <div className="mx-auto max-w-md rounded-2xl border border-brand-line bg-white p-10 text-center">
          <p className="font-serif text-xl font-semibold text-brand-ink">No dishes match your search</p>
          <p className="mt-2 text-sm text-brand-muted">Try another keyword or view the complete menu.</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSelectedCategory("all");
            }}
            className="btn-3d-red mt-5 inline-flex min-h-[44px] items-center rounded-full bg-brand-red px-5 text-sm font-bold text-white hover:bg-brand-red-dark"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3.5 lg:grid-cols-3 xl:grid-cols-4">
          {filteredItems.map((item, idx) => (
            <Reveal
              key={item.id}
              className="h-full min-w-0"
              variant="up"
              y={18}
              duration={0.45}
              delay={(idx % 4) * 0.04}
            >
              <DishCard item={item} onSelect={setActiveDish} />
            </Reveal>
          ))}
        </div>
      )}

      {activeDish ? <DishDialog item={activeDish} onClose={() => setActiveDish(null)} /> : null}
    </div>
  );
}
