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
      className="card-3d card-3d-tilt group flex h-full min-w-0 flex-row overflow-hidden rounded-xl sm:flex-col"
    >
      <button
        type="button"
        onClick={() => onSelect(item)}
        aria-label={`View ${item.nameEn}`}
        className="relative block w-28 shrink-0 self-stretch overflow-hidden bg-[#f8efe2] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-red sm:w-full sm:aspect-[16/9]"
      >
        <Image
          src={item.imageUrl}
          alt={item.nameEn}
          fill
          sizes="(max-width: 640px) 30vw, (max-width: 1024px) 50vw, 25vw"
          className={
            isCutout
              ? "object-contain p-1.5 transition duration-300 group-hover:scale-105"
              : "object-cover transition duration-300 group-hover:scale-105"
          }
        />
      </button>

      <div className="flex min-w-0 flex-1 flex-col p-2.5 sm:p-3">
        <div className="flex items-center justify-between gap-1.5 text-[11px] font-semibold text-brand-muted">
          <span className="truncate">{item.categoryNameEn || item.categorySlug}</span>
          {item.badge ? (
            <span className="shrink-0 rounded-full bg-brand-yellow/50 px-1.5 py-0.5 text-[9px] font-bold normal-case tracking-normal text-brand-ink">
              {item.badge}
            </span>
          ) : item.isFeatured ? (
            <span className="shrink-0 rounded-full bg-brand-red/10 px-1.5 py-0.5 text-[9px] font-bold normal-case tracking-normal text-brand-red">
              Signature
            </span>
          ) : null}
        </div>

        <h3 className="mt-0.5 font-serif text-sm font-semibold leading-snug text-brand-ink sm:text-base">
          <button
            type="button"
            tabIndex={-1}
            onClick={() => onSelect(item)}
            className="line-clamp-2 text-left hover:text-brand-red"
          >
            {item.nameEn}
          </button>
        </h3>

        <p dir="rtl" lang="ur" className="mt-0.5 text-left font-urdu text-xs text-brand-red-deep sm:text-[13px]">
          {item.nameUr}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 pt-1.5">
          <div className="min-w-0 leading-tight">
            <span className="block text-[10px] font-medium text-brand-muted">
              {portionTags.length > 1 ? "From" : portionTags[0]?.label || "Price"}
            </span>
            <span className="block text-xs font-extrabold text-brand-red sm:text-sm">
              {startingPrice !== null ? formatPkr(startingPrice) : "—"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSelect(item)}
            data-testid={`open-dish-${item.id}`}
            disabled={!item.isAvailable}
            className="btn-3d-red inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-full bg-brand-red px-3 text-xs font-bold text-white hover:bg-brand-red-dark disabled:cursor-not-allowed disabled:bg-brand-line disabled:shadow-none sm:min-h-[40px]"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {item.isAvailable ? (portionTags.length > 1 ? "Choose" : "Order") : "Sold out"}
          </button>
        </div>
      </div>
    </article>
  );
}
