"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Phone, ShoppingBag, X } from "lucide-react";
import { BRAND } from "@/lib/constants/brand";
import { useCartStore } from "@/features/cart/store";
import { useHydrated } from "@/hooks/use-hydrated";
import { cn } from "@/lib/utils";
import { telHref } from "@/lib/utils";

const NAV_ITEMS = [
  { label: "Home", href: "/" },
  { label: "Menu", href: "/menu" },
  { label: "About", href: "/about" },
  { label: "Visit Us", href: "/visit" }
];

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const openCart = useCartStore((s) => s.openCart);
  const rawCount = useCartStore((s) => s.items.reduce((sum, i) => sum + i.quantity, 0));
  const hydrated = useHydrated();
  const count = hydrated ? rawCount : 0;

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  return (
    <>
      <div className="bg-brand-red-deep text-white text-xs sm:text-sm">
        <div className="mx-auto flex max-w-site flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <p className="flex items-center gap-2 font-medium">
            <span className="inline-block h-2 w-2 rounded-full bg-brand-yellow" aria-hidden="true" />
            Open daily · 12:00 PM – 12:00 AM
          </p>
          <p dir="rtl" lang="ur" className="hidden font-urdu text-sm text-brand-yellow sm:block">
            {BRAND.taglineUr}
          </p>
          <div className="flex items-center gap-4">
            <span className="hidden md:inline text-white/90">Multan Road, Sahiwal</span>
            <a
              href={telHref(BRAND.phonePrimaryTel)}
              className="inline-flex min-h-[32px] items-center gap-1.5 font-semibold text-brand-yellow hover:underline"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              {BRAND.phoneDisplay}
            </a>
          </div>
        </div>
      </div>

      <header
        data-testid="site-header"
        className="sticky top-0 z-40 border-b border-brand-line bg-brand-cream/95 shadow-sm backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-site items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <Link
            href="/"
            aria-label={BRAND.nameUr}
            className="flex shrink-0 items-center rounded-lg py-1"
          >
            <Image
              src={BRAND.logoPath}
              alt={BRAND.nameUr}
              width={BRAND.logoWidth}
              height={BRAND.logoHeight}
              priority
              className="h-11 w-auto object-contain sm:h-14 lg:h-16"
            />
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-full px-3.5 py-2.5 text-sm font-semibold transition-colors",
                    active
                      ? "bg-brand-red text-white"
                      : "text-brand-ink hover:bg-brand-sand hover:text-brand-red-dark"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openCart}
              data-testid="header-cart-button"
              aria-label={`Open cart${count > 0 ? `, ${count} items` : ""}`}
              className="relative inline-flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-full border-2 border-brand-red bg-white px-3.5 text-sm font-bold text-brand-red transition hover:bg-brand-red hover:text-white"
            >
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />
              <span className="hidden sm:inline">Cart</span>
              <span
                data-testid="cart-badge"
                className={cn(
                  "inline-flex min-w-[24px] items-center justify-center rounded-full px-1.5 text-xs font-extrabold",
                  count > 0 ? "bg-brand-red text-white" : "bg-brand-sand text-brand-ink"
                )}
              >
                {count}
              </span>
            </button>

            <a
              href={telHref(BRAND.phonePrimaryTel)}
              className="hidden min-h-[44px] items-center gap-2 rounded-full bg-brand-red px-4 text-sm font-bold text-white shadow-sm transition hover:bg-brand-red-dark md:inline-flex"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              Call Now
            </a>

            <button
              type="button"
              data-testid="mobile-menu-toggle"
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-panel"
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              onClick={() => setMobileOpen((o) => !o)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-brand-line bg-white text-brand-ink lg:hidden"
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {mobileOpen ? (
          <nav
            id="mobile-nav-panel"
            data-testid="mobile-nav-panel"
            aria-label="Mobile navigation"
            className="border-t border-brand-line bg-white px-4 pb-5 pt-3 shadow-lg lg:hidden"
          >
            <ul className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                return (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "block min-h-[46px] rounded-xl px-4 py-3 text-base font-semibold transition",
                      active ? "bg-brand-cream font-bold text-brand-red" : "text-brand-ink hover:bg-brand-cream"
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
                );
              })}
            </ul>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <a
                href={telHref(BRAND.phonePrimaryTel)}
                onClick={() => setMobileOpen(false)}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-brand-red px-4 text-sm font-bold text-white"
              >
                <Phone className="h-4 w-4" /> Call Now
              </a>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openCart();
                }}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-brand-sand px-4 text-sm font-bold text-brand-ink"
              >
                <ShoppingBag className="h-4 w-4" /> Cart ({count})
              </button>
            </div>
          </nav>
        ) : null}
      </header>
    </>
  );
}
