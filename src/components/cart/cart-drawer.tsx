"use client";

import { useRef } from "react";
import { usePathname } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import { useCartStore } from "@/features/cart/store";
import { useModalA11y } from "@/components/ui/use-dialog-a11y";
import { useHydrated } from "@/hooks/use-hydrated";
import { formatPkr } from "@/lib/pricing/pricing";
import { CartPanel } from "./cart-panel";

export function CartDrawer() {
  const pathname = usePathname();
  const isOpen = useCartStore((s) => s.isOpen);
  const closeCart = useCartStore((s) => s.closeCart);
  const items = useCartStore((s) => s.items);
  const hydrated = useHydrated();
  const panelRef = useRef<HTMLDivElement>(null);
  useModalA11y(isOpen, closeCart, panelRef);

  const count = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + i.unitPricePkr * i.quantity, 0);
  const showMobileBar = hydrated && count > 0 && !isOpen && pathname !== "/checkout";

  return (
    <>
      {showMobileBar ? (
        <div
          data-testid="mobile-cart-bar"
          className="fixed inset-x-3 bottom-3 z-30 md:hidden"
        >
          <div className="mx-auto max-w-md rounded-full bg-brand-red p-2 pl-5 text-white shadow-2xl ring-4 ring-white/80">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-white/85">{count} item{count === 1 ? "" : "s"} in your order</p>
                <p className="text-base font-extrabold leading-tight">{formatPkr(subtotal)}</p>
              </div>
              <button
                type="button"
                onClick={() => useCartStore.getState().openCart()}
                className="inline-flex min-h-[46px] shrink-0 items-center gap-2 rounded-full bg-brand-yellow px-5 text-sm font-extrabold text-brand-ink hover:bg-white"
              >
                <ShoppingBag className="h-4 w-4" /> View Order
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {isOpen ? (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeCart();
          }}
        >
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Shopping cart"
            tabIndex={-1}
            data-testid="cart-drawer"
            className="ml-auto flex h-full w-full max-w-md flex-col bg-white shadow-2xl outline-none"
          >
            <CartPanel showCloseButton onNavigate={closeCart} />
          </div>
        </div>
      ) : null}
    </>
  );
}
