"use client";

import Image from "next/image";
import Link from "next/link";
import { Clock, MapPin, Phone, ShieldCheck } from "lucide-react";
import { BRAND } from "@/lib/constants/brand";
import { telHref, cn } from "@/lib/utils";
import { useCartStore } from "@/features/cart/store";
import { useHydrated } from "@/hooks/use-hydrated";
import { usePathname } from "next/navigation";
import type { RestaurantSettings } from "@/types/menu";

function formatPhoneDisplay(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("92") && digits.length === 12) {
    const local = `0${digits.slice(2)}`;
    return `${local.slice(0, 4)}-${local.slice(4)}`;
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  }
  return raw;
}

export function SiteFooter({ settings }: { settings?: RestaurantSettings }) {
  const address = settings?.address || BRAND.address;
  const hours = settings?.openingHours || BRAND.openingHours;
  const whatsapp = settings?.whatsappNumber || BRAND.whatsappNumber;
  const pathname = usePathname();
  const rawCount = useCartStore((s) => s.items.reduce((sum, i) => sum + i.quantity, 0));
  const hydrated = useHydrated();
  const showMobileCartBar = hydrated && rawCount > 0 && pathname !== "/checkout";

  const p1Raw = settings?.phonePrimary || BRAND.phonePrimaryTel;
  const waDigits = whatsapp.replace(/\D/g, "");

  return (
    <footer className="bg-brand-ink-red text-white">
      <div className="mx-auto max-w-site px-4 pt-9 sm:px-6 sm:pt-10">
        <div className="grid gap-7 md:grid-cols-2 md:gap-8 lg:grid-cols-4">
          <div>
            <Image
              src={BRAND.logoPath}
              alt={BRAND.nameUr}
              width={BRAND.logoWidth}
              height={BRAND.logoHeight}
              className="h-20 w-auto object-contain sm:h-24"
              loading="lazy"
            />
            <p
              dir="rtl"
              lang="ur"
              className="mt-1 max-w-[300px] text-left font-urdu text-lg text-brand-yellow"
            >
              {BRAND.taglineUr}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-white/80">
              Famous desi murgh karahis, charcoal BBQ and fresh tandoor breads — serving families from Burewala and Chichawatni to Sahiwal.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-widest text-brand-yellow">Explore</h3>
            <ul className="mt-3 space-y-1.5 text-sm">
              <li><Link className="inline-flex min-h-[32px] items-center text-white/85 hover:text-white" href="/">Home</Link></li>
              <li><Link className="inline-flex min-h-[32px] items-center text-white/85 hover:text-white" href="/menu">Complete Menu</Link></li>
              <li><Link className="inline-flex min-h-[32px] items-center text-white/85 hover:text-white" href="/about">Our Story</Link></li>
              <li><Link className="inline-flex min-h-[32px] items-center text-white/85 hover:text-white" href="/visit">Visit Us</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-widest text-brand-yellow">Visit &amp; Contact</h3>
            <ul className="mt-3 space-y-2 text-sm text-white/85">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-yellow" aria-hidden="true" />
                <span>{address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-brand-yellow" aria-hidden="true" />
                <span>{hours}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-brand-yellow" aria-hidden="true" />
                <a href={telHref(p1Raw)} className="inline-flex min-h-[32px] items-center hover:text-brand-yellow">
                  {formatPhoneDisplay(p1Raw)}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <MessageCircleIcon className="h-4 w-4 shrink-0 text-brand-yellow" />
                <span>WhatsApp:{" "}
                  <a
                    href={`https://wa.me/${waDigits}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[32px] items-center font-semibold text-brand-yellow hover:underline"
                  >
                    +92 {formatPhoneDisplay(whatsapp).replace(/^0/, "")}
                  </a>
                </span>
              </li>
            </ul>
            <p className="mt-2 text-xs text-white/65">Facebook &amp; Instagram: Al Aziz Hotel</p>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-widest text-brand-yellow">Order &amp; Management</h3>
            <p className="mt-3 text-sm leading-relaxed text-white/80">
              Order online and your order is saved and sent directly to our team on WhatsApp. Delivery charges are confirmed by our team on WhatsApp.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <Link
                href="/menu"
                className="btn-3d-yellow inline-flex min-h-[44px] items-center rounded-full bg-brand-yellow px-5 text-sm font-extrabold text-brand-ink hover:bg-brand-yellow"
              >
                Order Online
              </Link>
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/25 px-4 text-xs font-semibold text-white/85 transition hover:bg-white/10 hover:text-white"
              >
                <ShieldCheck className="h-3.5 w-3.5" /> Staff Login
              </Link>
            </div>
          </div>
        </div>

        {/* Dynamic bottom clearance on mobile keeps copyright and floating buttons clear of the fixed cart bar */}
        <div
          className={cn(
            "mt-8 flex flex-col items-center justify-between gap-2 border-t border-white/15 pt-5 text-center text-xs text-white/70 md:flex-row md:pb-10 md:text-left",
            showMobileCartBar ? "pb-40" : "pb-24"
          )}
        >
          <p>© {new Date().getFullYear()} {BRAND.nameUr} — Multan Road, Sahiwal.</p>
          <p>Famous desi murgh from Burewala &amp; Chichawatni</p>
        </div>
      </div>
    </footer>
  );
}

function MessageCircleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
    </svg>
  );
}
