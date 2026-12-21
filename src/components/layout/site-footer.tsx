import Image from "next/image";
import Link from "next/link";
import { Clock, MapPin, Phone, ShieldCheck } from "lucide-react";
import { BRAND } from "@/lib/constants/brand";
import { telHref } from "@/lib/utils";
import type { RestaurantSettings } from "@/types/menu";

export function SiteFooter({ settings }: { settings?: RestaurantSettings }) {
  const address = settings?.address || BRAND.address;
  const hours = settings?.openingHours || BRAND.openingHours;
  const whatsapp = settings?.whatsappNumber || BRAND.whatsappNumber;

  return (
    <footer className="bg-brand-ink-red text-white">
      <div className="mx-auto max-w-site px-4 pt-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Image
              src={BRAND.logoPath}
              alt={BRAND.nameUr}
              width={BRAND.logoWidth}
              height={BRAND.logoHeight}
              className="h-24 w-auto object-contain"
              loading="lazy"
            />
            <p
              dir="rtl"
              lang="ur"
              className="mt-2 max-w-[300px] font-urdu text-xl text-brand-yellow"
            >
              {BRAND.taglineUr}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-white/80">
              Famous desi murgh karahis, charcoal BBQ and fresh tandoor breads — serving families from Burewala and Chichawatni to Sahiwal.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-widest text-brand-yellow">Explore</h3>
            <ul className="mt-4 space-y-2 text-sm">
              <li><Link className="inline-block py-1 text-white/85 hover:text-white" href="/">Home</Link></li>
              <li><Link className="inline-block py-1 text-white/85 hover:text-white" href="/menu">Complete Menu</Link></li>
              <li><Link className="inline-block py-1 text-white/85 hover:text-white" href="/about">Our Story</Link></li>
              <li><Link className="inline-block py-1 text-white/85 hover:text-white" href="/visit">Visit Us</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-widest text-brand-yellow">Visit &amp; Contact</h3>
            <ul className="mt-4 space-y-3 text-sm text-white/85">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-yellow" />
                <span>{address}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-yellow" />
                <span>{hours}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-brand-yellow" />
                <a href={telHref(settings?.phonePrimary || BRAND.phonePrimaryTel)} className="hover:text-brand-yellow">
                  {settings?.phonePrimary ? settings.phonePrimary.replace(/^\+92/, "0") : BRAND.phoneDisplay}
                </a>
              </li>
              <li className="text-white/75">
                WhatsApp orders:{" "}
                <a
                  href={`https://wa.me/${whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-brand-yellow hover:underline"
                >
                  +{whatsapp}
                </a>
              </li>
            </ul>
            <p className="mt-4 text-xs text-white/65">Facebook &amp; Instagram: Al Aziz Hotel</p>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-widest text-brand-yellow">Order &amp; Management</h3>
            <p className="mt-4 text-sm leading-relaxed text-white/80">
              Order online and your order is saved and sent directly to our team on WhatsApp. Delivery charges are confirmed by our team on WhatsApp.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link
                href="/menu"
                className="inline-flex min-h-[44px] items-center rounded-full bg-brand-yellow px-5 text-sm font-extrabold text-brand-ink transition hover:bg-white"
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

        {/* Extra bottom padding on mobile guarantees the fixed mobile cart bar never overlaps footer content */}
        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/15 pb-32 pt-6 text-center text-xs text-white/70 md:flex-row md:pb-8 md:text-left">
          <p>© {new Date().getFullYear()} العزیز ریسٹورنٹ ساہیوال — Multan Road, Sahiwal.</p>
          <p>Famous desi murgh from Burewala &amp; Chichawatni</p>
        </div>
      </div>
    </footer>
  );
}
