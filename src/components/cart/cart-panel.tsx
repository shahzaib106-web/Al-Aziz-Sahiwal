"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCartStore } from "@/features/cart/store";
import { formatPkr, portionLabel } from "@/lib/pricing/pricing";

interface CartPanelProps {
  onNavigate?: () => void;
  showCloseButton?: boolean;
}

export function CartPanel({ onNavigate, showCloseButton = false }: CartPanelProps) {
  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const updateInstructions = useCartStore((s) => s.updateInstructions);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clearCart);
  const closeCart = useCartStore((s) => s.closeCart);

  const subtotal = items.reduce((sum, i) => sum + i.unitPricePkr * i.quantity, 0);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-brand-line px-5 py-4">
        <div className="flex items-center gap-2.5">
          <ShoppingBag className="h-5 w-5 text-brand-red" aria-hidden="true" />
          <h2 className="text-lg font-bold text-brand-ink">Your Order</h2>
          <span className="rounded-full bg-brand-cream px-2.5 py-0.5 text-xs font-bold text-brand-red">
            {items.reduce((s, i) => s + i.quantity, 0)} items
          </span>
        </div>
        {showCloseButton ? (
          <button
            type="button"
            aria-label="Close cart"
            onClick={closeCart}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-brand-muted hover:bg-brand-cream hover:text-brand-ink"
          >
            <X className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-cream">
            <ShoppingBag className="h-8 w-8 text-brand-red" />
          </div>
          <p className="mt-4 font-serif text-xl font-semibold text-brand-ink">Your cart is empty</p>
          <p className="mt-2 max-w-xs text-sm text-brand-muted">
            Choose your favourite karahi, BBQ or tandoor breads from our complete menu.
          </p>
          <Link
            href="/menu"
            onClick={onNavigate}
            className="mt-6 inline-flex min-h-[48px] items-center rounded-full bg-brand-red px-6 text-sm font-bold text-white hover:bg-brand-red-dark"
          >
            Browse the Menu
          </Link>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-end border-b border-brand-line bg-brand-cream/60 px-5 py-2.5">
            <button
              type="button"
              data-testid="cart-clear-button"
              onClick={clearCart}
              className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-bold text-brand-red hover:underline"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear cart
            </button>
          </div>

          <ul className="flex-1 divide-y divide-brand-line overflow-y-auto px-5" data-testid="cart-items-list">
            {items.map((item) => {
              const lineTotal = item.unitPricePkr * item.quantity;
              return (
                <li
                  key={item.key}
                  data-testid={`cart-item-${item.menuItemId}`}
                  data-cart-key={item.key}
                  className="py-4"
                >
                  <div className="flex gap-3">
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-brand-cream">
                      <Image
                        src={item.imageUrl}
                        alt={item.nameEn}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold leading-snug text-brand-ink">{item.nameEn}</h3>
                        <button
                          type="button"
                          aria-label={`Remove ${item.nameEn}`}
                          data-testid={`cart-remove-${item.menuItemId}`}
                          onClick={() => removeItem(item.key)}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-brand-muted hover:bg-red-50 hover:text-brand-red"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-0.5 text-xs font-semibold text-brand-muted">
                        Portion: <span data-testid={`cart-portion-${item.menuItemId}`}>{portionLabel(item.portion)}</span>
                      </p>
                      <p className="text-xs text-brand-muted">
                        Unit price: <span className="font-semibold text-brand-ink">{formatPkr(item.unitPricePkr)}</span>
                      </p>
                      {item.options && item.options.length > 0 ? (
                        <p className="mt-0.5 text-xs text-brand-muted" data-testid={`cart-options-${item.menuItemId}`}>
                          Options: <span className="font-semibold text-brand-ink">{item.options.map((o) => o.name).join(", ")}</span>
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div className="inline-flex items-center rounded-lg border border-brand-line bg-white">
                      <button
                        type="button"
                        aria-label={`Decrease ${item.nameEn} quantity`}
                        disabled={item.quantity <= 1}
                        onClick={() => updateQuantity(item.key, item.quantity - 1)}
                        className="inline-flex h-10 w-10 items-center justify-center text-brand-ink hover:bg-brand-cream disabled:opacity-40"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span
                        data-testid={`cart-qty-${item.menuItemId}`}
                        className="min-w-[34px] text-center text-sm font-bold text-brand-ink"
                      >
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase ${item.nameEn} quantity`}
                        onClick={() => updateQuantity(item.key, item.quantity + 1)}
                        className="inline-flex h-10 w-10 items-center justify-center text-brand-ink hover:bg-brand-cream"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <span
                      data-testid={`cart-line-total-${item.menuItemId}`}
                      className="text-base font-extrabold text-brand-red"
                    >
                      {formatPkr(lineTotal)}
                    </span>
                  </div>

                  <div className="mt-2.5">
                    <label className="sr-only" htmlFor={`instr-${item.key}`}>
                      Special instructions for {item.nameEn}
                    </label>
                    <input
                      id={`instr-${item.key}`}
                      type="text"
                      maxLength={500}
                      value={item.instructions}
                      placeholder="Add instructions (e.g. extra spicy)"
                      data-testid={`cart-instructions-${item.menuItemId}`}
                      onChange={(e) => updateInstructions(item.key, e.target.value)}
                      className="min-h-[40px] w-full rounded-lg border border-brand-line bg-brand-cream/50 px-3 text-xs text-brand-ink placeholder:text-brand-muted/70 focus:border-brand-red focus:outline-none"
                    />
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="border-t border-brand-line bg-white p-5 shadow-[0_-8px_24px_-16px_rgba(0,0,0,0.2)]">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-brand-muted">Subtotal</span>
              <span data-testid="cart-subtotal" className="text-2xl font-extrabold text-brand-ink">
                {formatPkr(subtotal)}
              </span>
            </div>
            <p className="mt-1 text-xs text-brand-muted">
              {subtotal > 0 ? "Delivery charges (if any) are confirmed on WhatsApp. Prices in PKR." : ""}
            </p>
            <Link
              href="/checkout"
              data-testid="cart-checkout-button"
              onClick={onNavigate}
              className="mt-4 flex min-h-[52px] w-full items-center justify-center rounded-full bg-brand-red text-base font-bold text-white transition hover:bg-brand-red-dark"
            >
              Proceed to Checkout
            </Link>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <Link
                href="/menu"
                onClick={onNavigate}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-brand-line bg-brand-cream px-3 text-xs font-bold text-brand-ink hover:bg-brand-sand"
              >
                Add More Dishes
              </Link>
              <Link
                href="/"
                onClick={onNavigate}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-brand-line bg-white px-3 text-xs font-bold text-brand-ink hover:bg-brand-cream"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
