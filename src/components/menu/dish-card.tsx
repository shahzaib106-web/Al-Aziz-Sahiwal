"use client";

import Image from "next/image";
import { Plus } from "lucide-react";
import type { MenuItem } from "@/types/menu";
import { formatPkr, getStartingPrice, portionLabel } from "@/lib/pricing/pricing";

interface DishCardProps {
  item: MenuItem;
  onSelect: (item: MenuItem) => void;
}

export function DishCard({ item, onSelect }: DishCardProps) {
  const isCutout = item.imagePath.includes("cutout-") || item.imagePath.includes("/cutout-");
  const startingPrice = getStartingPrice(
    item.prices.map((p) => ({ portion: p.portion, price_pkr: p.pricePkr, is_available: p.isAvailable }))
  );
  const portionTags = item.prices.map((p) => ({
    portion: p.portion,
    label: portionLabel(p.portion),
    price: p.pricePkr
  }));

  return (
    <article
      data-testid={`dish-card-${item.id}`}
      data-dish-name={item.nameEn}
      className="group flex h-full flex-col overflow-hidden rounded-card border border-brand-line bg-white shadow-card transition duration-200 hover:-translate-y-1 hover:shadow-brand"
    >
      <button
        type="button"
        onClick={() => onSelect(item)}
        aria-label={`View ${item.nameEn}`}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-[#f8efe2] text-left focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-red"
      >
        <Image
          src={item.imageUrl}
          alt={item.nameEn}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className={isCutout ? "object-contain p-4 transition duration-300 group-hover:scale-105" : "object-cover transition duration-300 group-hover:scale-105"}
        />
      </button>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider text-brand-muted">
          <span>{item.categoryNameEn || item.categorySlug}</span>
          {item.badge ? (
            <span className="rounded-full bg-brand-yellow/60 px-2.5 py-0.5 text-[11px] font-bold text-brand-ink">
              {item.badge}
            </span>
          ) : item.isFeatured ? (
            <span className="rounded-full bg-brand-red/10 px-2.5 py-0.5 text-[11px] font-bold text-brand-red">
              Signature
            </span>
          ) : null}
        </div>

        <h3 className="mt-1.5 font-serif text-xl font-semibold leading-snug text-brand-ink">
          <button
            type="button"
            onClick={() => onSelect(item)}
            className="text-left hover:text-brand-red"
          >
            {item.nameEn}
          </button>
        </h3>

        <p dir="rtl" lang="ur" className="mt-1 font-urdu text-base text-brand-red-deep">
          {item.nameUr}
        </p>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-brand-muted">{item.description}</p>

        <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Available portions">
          {portionTags.map((pt) => (
            <span
              key={pt.portion}
              className="rounded-lg bg-brand-cream px-2 py-1 text-xs font-semibold text-brand-ink ring-1 ring-brand-line"
            >
              {pt.label}: <span className="text-brand-red-dark">{formatPkr(pt.price)}</span>
            </span>
          ))}
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
              {portionTags.length > 1 ? "Starting from" : "Price"}
            </span>
            <span className="text-lg font-extrabold text-brand-red">
              {startingPrice !== null ? formatPkr(startingPrice) : "—"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSelect(item)}
            data-testid={`open-dish-${item.id}`}
            disabled={!item.isAvailable}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-brand-red px-4 text-sm font-bold text-white transition hover:bg-brand-red-dark disabled:cursor-not-allowed disabled:bg-brand-line"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {item.isAvailable ? (portionTags.length > 1 ? "Choose" : "Order") : "Unavailable"}
          </button>
        </div>
      </div>
    </article>
  );
}
