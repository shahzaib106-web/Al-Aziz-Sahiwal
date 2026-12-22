"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { Check, Minus, Plus, ShoppingBag, X } from "lucide-react";
import type { MenuItem, MenuPrice, Portion } from "@/types/menu";
import type { CartOptionSelection } from "@/types/cart";
import { computeLineTotal, computeUnitPrice, formatPkr, portionLabel } from "@/lib/pricing/pricing";
import { useCartStore } from "@/features/cart/store";
import { useModalA11y } from "@/components/ui/use-dialog-a11y";

interface DishDialogProps {
  item: MenuItem | null;
  onClose: () => void;
}

export function DishDialog({ item, onClose }: DishDialogProps) {
  const isOpen = Boolean(item);
  const panelRef = useRef<HTMLDivElement>(null);
  useModalA11y(isOpen, onClose, panelRef);

  const availablePrices = useMemo(
    () => (item ? item.prices.filter((p) => p.isAvailable && p.pricePkr > 0) : []),
    [item]
  );

  const [selectedPortion, setSelectedPortion] = useState<Portion>("single");
  const [quantity, setQuantity] = useState(1);
  const [instructions, setInstructions] = useState("");
  const [selectedOptions, setSelectedOptions] = useState<CartOptionSelection[]>([]);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (item) {
      const first = item.prices.filter((p) => p.isAvailable && p.pricePkr > 0)[0];
      setSelectedPortion(first ? first.portion : "single");
      setQuantity(1);
      setInstructions("");
      setSelectedOptions([]);
      setAdded(false);
    }
  }, [item]);

  const selectedPrice: MenuPrice | undefined = availablePrices.find((p) => p.portion === selectedPortion);
  const activeOptions = item ? item.options.filter((o) => o.isActive) : [];
  const optionGroups = Array.from(new Set(activeOptions.map((o) => o.optionGroup)));
  const requiredGroups = Array.from(
    new Set(activeOptions.filter((o) => o.isRequired).map((o) => o.optionGroup))
  );
  const missingRequiredGroups = requiredGroups.filter(
    (g) => !selectedOptions.some((s) => s.group === g)
  );

  let liveTotal = 0;
  if (selectedPrice) {
    const unit = computeUnitPrice(
      selectedPrice.pricePkr,
      selectedOptions.map((o) => ({ id: o.id, priceDeltaPkr: o.priceDeltaPkr }))
    );
    liveTotal = computeLineTotal(unit, Math.max(1, quantity));
  }
  const unitPricePkr = selectedPrice
    ? computeUnitPrice(
        selectedPrice.pricePkr,
        selectedOptions.map((o) => ({ id: o.id, priceDeltaPkr: o.priceDeltaPkr }))
      )
    : 0;

  const addItem = useCartStore((s) => s.addItem);
  const openCartDrawer = useCartStore((s) => s.openCart);

  if (!item) return null;

  const isCutout = item.imagePath.includes("cutout-") || item.imagePath.includes("/cutout-");

  const handleAdd = () => {
    if (!item.isAvailable || !selectedPrice || missingRequiredGroups.length > 0) return;
    addItem({
      menuItemId: item.id,
      nameEn: item.nameEn,
      nameUr: item.nameUr,
      imageUrl: item.imageUrl,
      portion: selectedPrice.portion,
      unitPricePkr,
      quantity,
      instructions: instructions.trim(),
      options: selectedOptions,
      openDrawer: false
    });
    setAdded(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dish-dialog-title"
        tabIndex={-1}
        data-testid="dish-dialog"
        className="flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl outline-none sm:max-h-[90vh] sm:rounded-3xl"
      >
        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto">
          <div className="relative h-36 w-full shrink-0 overflow-hidden bg-[#f8efe2] sm:h-52">
            <Image
              src={item.imageUrl}
              alt={item.nameEn}
              fill
              sizes="(max-width: 640px) 100vw, 672px"
              className={isCutout ? "object-contain p-3" : "object-cover"}
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/10" />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dish details"
              className="absolute right-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-brand-ink shadow-md hover:bg-white"
            >
              <X className="h-5 w-5" />
            </button>
            {item.isFeatured ? (
              <span className="absolute left-3 top-3 max-w-[calc(100%-80px)] truncate rounded-full bg-brand-red px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow">
                Signature Dish
              </span>
            ) : null}
          </div>

          <div className="p-4 sm:p-6">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-brand-muted">
              <span>{item.categoryNameEn}</span>
              <span aria-hidden="true">·</span>
              <span className={item.isAvailable ? "text-green-700" : "text-brand-red"}>
                {item.isAvailable ? "Available" : "Currently unavailable"}
              </span>
            </div>

            <h3 id="dish-dialog-title" className="mt-1 font-serif text-xl font-semibold text-brand-ink sm:text-3xl">
              {item.nameEn}
            </h3>
            <p dir="rtl" lang="ur" className="mt-0.5 text-left font-urdu text-base text-brand-red-deep sm:text-lg">
              {item.nameUr}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">{item.description}</p>

            <fieldset className="mt-4">
              <legend className="text-sm font-bold text-brand-ink">Choose Portion</legend>
              <div className="mt-2 flex flex-wrap gap-2.5" role="radiogroup" aria-label="Portion">
                {availablePrices.map((p) => {
                  const active = selectedPortion === p.portion;
                  return (
                    <button
                      key={p.portion}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      data-testid={`portion-${p.portion}`}
                      onClick={() => {
                        setSelectedPortion(p.portion);
                        setAdded(false);
                      }}
                      className={`min-h-[52px] flex-1 rounded-xl border-2 px-4 py-2 text-left transition ${
                        active
                          ? "border-brand-red bg-brand-red text-white shadow-[0_3px_0_0_#7c070d]"
                          : "border-brand-line bg-brand-cream text-brand-ink hover:border-brand-red"
                      }`}
                    >
                      <span className="block text-sm font-bold">{portionLabel(p.portion)}</span>
                      <span className={`block text-xs font-semibold ${active ? "text-brand-yellow" : "text-brand-red-dark"}`}>
                        {formatPkr(p.pricePkr)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {optionGroups.map((group) => {
              const groupOpts = activeOptions.filter((o) => o.optionGroup === group);
              return (
                <fieldset key={group} className="mt-4">
                  <legend className="text-sm font-bold text-brand-ink">
                    {group}
                    {requiredGroups.includes(group) ? (
                      <span className="ml-2 text-xs font-semibold text-brand-red">(Required)</span>
                    ) : null}
                  </legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {groupOpts.map((opt) => {
                      const chosen = selectedOptions.some((s) => s.id === opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`option-${opt.id}`}
                          aria-pressed={chosen}
                          onClick={() =>
                            setSelectedOptions((prev) =>
                              chosen ? prev.filter((s) => s.id !== opt.id) : [...prev, {
                                id: opt.id,
                                group: opt.optionGroup,
                                name: opt.optionName,
                                priceDeltaPkr: opt.priceDeltaPkr
                              }]
                            )
                          }
                          className={`min-h-[44px] rounded-full border px-3 py-1.5 text-xs font-semibold ${
                            chosen
                              ? "border-brand-red bg-brand-red text-white"
                              : "border-brand-line bg-brand-cream text-brand-ink"
                          }`}
                        >
                          {opt.optionName}
                          {opt.priceDeltaPkr > 0 ? ` (+${formatPkr(opt.priceDeltaPkr)})` : ""}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              );
            })}

            {optionGroups.length > 0 && missingRequiredGroups.length > 0 ? (
              <p role="status" data-testid="option-required-hint" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-brand-red">
                Please choose an option from: {missingRequiredGroups.join(", ")}
              </p>
            ) : null}

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <span className="block text-sm font-bold text-brand-ink">Quantity</span>
                <div className="mt-1.5 inline-flex items-center rounded-xl border-2 border-brand-line bg-brand-cream">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={quantity <= 1}
                    onClick={() => {
                      setQuantity((q) => Math.max(1, q - 1));
                      setAdded(false);
                    }}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-l-lg text-brand-ink hover:bg-white disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span
                    data-testid="dish-quantity"
                    aria-live="polite"
                    className="min-w-[48px] text-center text-lg font-extrabold text-brand-ink"
                  >
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={quantity >= 50}
                    onClick={() => {
                      setQuantity((q) => Math.min(50, q + 1));
                      setAdded(false);
                    }}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-r-lg text-brand-ink hover:bg-white disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="dish-instructions-input" className="block text-sm font-bold text-brand-ink">
                  Special instructions
                </label>
                <textarea
                  id="dish-instructions-input"
                  data-testid="dish-instructions"
                  rows={2}
                  maxLength={500}
                  value={instructions}
                  onChange={(e) => {
                    setInstructions(e.target.value);
                    setAdded(false);
                  }}
                  placeholder="e.g. less spicy, extra gravy"
                  className="mt-1.5 w-full rounded-xl border-2 border-brand-line bg-brand-cream px-3 py-2 text-sm text-brand-ink placeholder:text-brand-muted/70 focus:border-brand-red focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Sticky action bar — Add to Cart / View Cart is always visible without scrolling */}
        <div className="shrink-0 border-t border-brand-line bg-brand-cream px-4 pb-[max(0.875rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-10px_24px_-18px_rgba(0,0,0,0.35)] sm:px-6 sm:pb-4">
          {added ? (
            <div
              role="status"
              data-testid="add-confirmation"
              className="mb-2.5 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-800"
            >
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Added {quantity} × {item.nameEn} ({portionLabel(selectedPrice?.portion || selectedPortion)}) to your order.</span>
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 leading-tight">
              <span className="block text-xs font-semibold text-brand-muted">Total Price</span>
              <span data-testid="dish-live-price" className="block text-xl font-extrabold text-brand-red sm:text-2xl">
                {formatPkr(liveTotal)}
              </span>
            </div>

            {added ? (
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-full border-2 border-brand-red bg-white px-3.5 text-xs font-bold text-brand-red hover:bg-brand-cream sm:px-5 sm:text-sm"
                >
                  Continue Ordering
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    openCartDrawer();
                  }}
                  data-testid="dish-view-cart"
                  className="btn-3d-red inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-brand-red px-4 text-xs font-bold text-white hover:bg-brand-red-dark sm:px-5 sm:text-sm"
                >
                  View Cart
                </button>
              </div>
            ) : (
              <button
                type="button"
                data-testid="dish-add-to-cart"
                onClick={handleAdd}
                disabled={!item.isAvailable || !selectedPrice || missingRequiredGroups.length > 0}
                className="btn-3d-red inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-full bg-brand-red px-4 text-sm font-extrabold text-white hover:bg-brand-red-dark disabled:opacity-50 disabled:shadow-none sm:px-6 sm:text-base"
              >
                <ShoppingBag className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" aria-hidden="true" />
                Add to Cart
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
