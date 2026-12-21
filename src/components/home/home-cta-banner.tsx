import Link from "next/link";
import { Clock, MapPin, Phone, UtensilsCrossed } from "lucide-react";
import { BRAND } from "@/lib/constants/brand";
import { telHref } from "@/lib/utils";

export function HomeCtaBanner() {
  return (
    <section className="bg-brand-red-deep py-14 text-white sm:py-16">
      <div className="mx-auto flex max-w-site flex-col items-start justify-between gap-8 px-4 sm:px-6 lg:flex-row lg:items-center">
        <div className="max-w-xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-yellow">Dine-in · Takeaway · Home Delivery</p>
          <h2 className="mt-2 font-serif text-3xl font-semibold leading-tight text-white sm:text-4xl">
            Fresh off the coals on Multan Road.
          </h2>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-white/85">
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-4 w-4 text-brand-yellow" aria-hidden="true" /> Multan Road, Sahiwal
            </span>
            <span className="inline-flex items-center gap-2">
              <Clock className="h-4 w-4 text-brand-yellow" aria-hidden="true" /> 12:00 PM – 12:00 AM
            </span>
            <a href={telHref(BRAND.phonePrimaryTel)} className="inline-flex items-center gap-2 hover:text-brand-yellow">
              <Phone className="h-4 w-4 text-brand-yellow" aria-hidden="true" /> {BRAND.phoneDisplay}
            </a>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/menu"
            data-testid="home-banner-menu-cta"
            className="inline-flex min-h-[50px] items-center gap-2 rounded-full bg-brand-yellow px-6 text-sm font-extrabold text-brand-ink transition hover:bg-white"
          >
            <UtensilsCrossed className="h-4 w-4" aria-hidden="true" /> Order from Full Menu
          </Link>
          <Link
            href="/visit"
            className="inline-flex min-h-[50px] items-center rounded-full border border-white/50 px-6 text-sm font-bold text-white transition hover:bg-white/10"
          >
            Visit Us
          </Link>
        </div>
      </div>
    </section>
  );
}
