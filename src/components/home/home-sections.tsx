import Image from "next/image";
import Link from "next/link";
import { Beef, Bike, Clock, Flame, Home, MapPin, Phone, ShoppingBag, Store, UtensilsCrossed } from "lucide-react";
import { BRAND } from "@/lib/constants/brand";
import { SectionHeading } from "@/components/ui/section-heading";
import { Reveal } from "@/components/ui/scroll-reveal";
import { telHref } from "@/lib/utils";

export function OnlineOrderingSection({ compact = false }: { compact?: boolean }) {
  const steps = [
    {
      icon: UtensilsCrossed,
      title: "1. Pick your dishes",
      text: "Choose Half, Full or Single portions directly from our real kitchen menu — never guesswork.",
      compactText: "Choose real Half, Full or Single portions."
    },
    {
      icon: ShoppingBag,
      title: "2. Save your order",
      text: "Add instructions and checkout details. Your order is saved first with a unique AZ reference number.",
      compactText: "Get an AZ reference number saved to your order."
    },
    {
      icon: Bike,
      title: "3. Confirm on WhatsApp",
      text: "Your order opens ready-formatted in WhatsApp. Our team replies on WhatsApp to confirm your order.",
      compactText: "We confirm your order and delivery fee on WhatsApp."
    }
  ];

  if (compact) {
    return (
      <section id="order-online" className="bg-white py-6 sm:py-8">
        <div className="mx-auto max-w-site px-4 sm:px-6">
          <SectionHeading
            compact
            eyebrow="Online Ordering"
            eyebrowUr="آن لائن آرڈر کریں"
            title="Order Online in Three Simple Steps"
            subtitle="Home delivery, takeaway or dine-in — confirmed with us on WhatsApp."
          />
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3">
            {steps.map((step, idx) => (
              <Reveal key={step.title} className="h-full min-w-0" variant="up" delay={idx * 0.12}>
              <div
                className="tile-3d-cream flex h-full items-center gap-3 rounded-xl p-3"
              >
                <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-red text-white shadow-[0_3px_0_0_#7c070d]">
                  <step.icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-brand-ink">{step.title}</h3>
                  <p className="mt-0.5 text-xs leading-snug text-brand-muted">{step.compactText}</p>
                </div>
              </div>
              </Reveal>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Link
              href="/menu"
              className="btn-3d-red inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand-red px-6 text-sm font-bold text-white hover:bg-brand-red-dark"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Start Your Order
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="order-online" className="bg-brand-red-deep py-8 text-white sm:py-10">
      <div className="mx-auto max-w-site px-4 sm:px-6">
        <SectionHeading
          compact
          dark
          eyebrow="Online Ordering"
          eyebrowUr="آن لائن آرڈر کریں"
          title="Order Online in Three Simple Steps"
          subtitle="Home delivery, takeaway or dine in — order from home and confirm directly with our restaurant team on WhatsApp."
        />
        <div className="mt-5 grid gap-3 sm:grid-cols-3 sm:gap-4">
          {steps.map((step, idx) => (
            <Reveal key={step.title} className="h-full min-w-0" variant="up" delay={idx * 0.12}>
            <div className="h-full rounded-xl border border-white/15 bg-white/10 p-4">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-brand-yellow text-brand-ink">
                <step.icon className="h-4 w-4" aria-hidden="true" />
              </div>
              <h3 className="mt-2.5 font-serif text-lg font-semibold text-white">{step.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-white/85 sm:text-sm">{step.text}</p>
            </div>
            </Reveal>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link
            href="/menu"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand-yellow px-6 text-xs font-extrabold text-brand-ink transition hover:bg-white sm:text-sm"
          >
            Start Your Order
          </Link>
          <Link
            href="/checkout"
            className="inline-flex min-h-[44px] items-center rounded-full border border-white/40 px-6 text-xs font-bold text-white transition hover:bg-white/10 sm:text-sm"
          >
            Go to Checkout
          </Link>
        </div>
      </div>
    </section>
  );
}

export function StorySection() {
  return (
    <section id="our-story" className="bg-brand-cream py-8 sm:py-10">
      <div className="mx-auto grid max-w-site items-center gap-6 px-4 sm:px-6 lg:grid-cols-2">
        <Reveal variant="photo" className="min-w-0">
          <div className="grid grid-cols-2 gap-3">
                    <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-[#f8efe2]">
                      <Image
                        src="/images/restaurant/family-spread.webp"
                        alt="A family spread of karahis and breads from Al Aziz"
                        fill
                        sizes="(max-width: 1024px) 50vw, 300px"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex flex-col overflow-hidden rounded-2xl border border-brand-line bg-white">
                      <div className="relative aspect-square w-full">
                        <Image
                          src="/images/restaurant/multan-road-building.jpg"
                          alt="Al Aziz Hotel building on Multan Road, Sahiwal"
                          fill
                          sizes="(max-width: 1024px) 50vw, 300px"
                          className="object-cover"
                        />
                      </div>
                    </div>
                    <p className="col-span-2 text-center text-[11px] font-semibold text-brand-red-dark">
                      Our Sahiwal home · Al Aziz Hotel, Multan Road
                    </p>
                  </div>
        </Reveal>

        <Reveal variant="up" delay={0.1} className="min-w-0">
        <div>
          <SectionHeading
            animate={false}
            align="left"
            compact
            eyebrow="Our Story"
            eyebrowUr="ہماری کہانی"
            title="From Burewala to Sahiwal."
            subtitle="We are the famous desi murgh people — a family kitchen that built its name on honest, fragrant karahis."
          />
          <p dir="rtl" lang="ur" className="mt-2 text-left font-urdu text-base text-brand-red-deep sm:text-lg">
            بوریوالہ اور چیچہ وطنی کی کامیابی کے بعد پہلی بار آپ کے شہر ساہیوال میں
          </p>
          <p className="mt-2 text-xs leading-relaxed text-brand-muted sm:text-sm">
            From Burewala to Chichawatni and now Multan Road, Sahiwal — our karahi spices, slow-simmered gravies and charcoal recipes stay the same in our family dining hall and on home orders.
          </p>

          <ol className="mt-4 space-y-2" aria-label="Our journey">
            {BRAND.cities.map((city, idx) => (
              <li key={city.name} className="card-3d flex items-center gap-3 rounded-xl p-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-red font-serif text-sm font-bold text-white">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <h3 className="font-serif text-sm font-semibold text-brand-ink">{city.name}</h3>
                  <p className="text-xs text-brand-muted">{city.note}</p>
                </div>
              </li>
            ))}
          </ol>

          <Link
            href="/menu"
            className="btn-3d-red mt-4 inline-flex min-h-[42px] items-center rounded-full bg-brand-red px-5 text-xs font-bold text-white hover:bg-brand-red-dark sm:text-sm"
          >
            Browse Our Menu
          </Link>
        </div>
        </Reveal>
      </div>
    </section>
  );
}

export function WhyChooseUsSection() {
  const perks = [
    { icon: Beef, title: "Real desi murgh", text: "Karahi, shorba, Shinwari and Sulemani." },
    { icon: Home, title: "Family dining hall", text: "Spacious family hall on Multan Road." },
    { icon: Bike, title: "Home delivery", text: "Delivered across Sahiwal." },
    { icon: Flame, title: "Charcoal & tandoor", text: "Fresh BBQ and naan off the coals." }
  ];

  return (
    <section id="why-us" className="bg-brand-sand/70 py-8 sm:py-10">
      <div className="mx-auto max-w-site px-4 sm:px-6">
        <SectionHeading
          compact
          eyebrow="Why Choose Us"
          eyebrowUr="ہمیں کیوں چنیں"
          title="Why Families Choose Al Aziz"
          subtitle="Honest ingredients and portions on Multan Road."
        />
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
          {perks.map((p, idx) => (
            <Reveal key={p.title} className="h-full min-w-0" variant="up" delay={idx * 0.09}>
            <div className="card-3d h-full rounded-xl p-3 sm:p-4">
              <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-red/10 text-brand-red">
                <p.icon className="h-4 w-4" aria-hidden="true" />
              </div>
              <h3 className="mt-2 font-serif text-sm font-semibold text-brand-ink sm:text-base">{p.title}</h3>
              <p className="mt-1 text-xs leading-snug text-brand-muted">{p.text}</p>
            </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const GALLERY_IMAGES = [
  { src: "/images/dishes/desi-karahi.webp", alt: "Al Aziz special desi murgh karahi" },
  { src: "/images/dishes/mutton-rosh.webp", alt: "Roasted mutton Rosh platter garnished with lemon and onions" },
  { src: "/images/restaurant/family-spread.webp", alt: "Family dining spread with karahis, BBQ skewers and naan" },
  { src: "/images/dishes/boti-platter.webp", alt: "Charcoal grilled boti skewers platter served with salad and raita" },
  { src: "/images/dishes/biryani-photo.webp", alt: "Chicken biryani served in a clay handi" },
  { src: "/images/dishes/malai-boti.webp", alt: "Creamy malai boti skewers with raita" },
  { src: "/images/dishes/naan-photo.webp", alt: "Fresh butter-brushed tandoor naan bread" },
  { src: "/images/dishes/kheer.webp", alt: "Traditional kheer rice pudding garnished with pistachios" }
];

export function GallerySection() {
  return (
    <section id="gallery" className="bg-brand-cream py-8 sm:py-10">
      <div className="mx-auto max-w-site px-4 sm:px-6">
        <SectionHeading
          compact
          eyebrow="Gallery"
          eyebrowUr="گیلری"
          title="Fresh from Our Kitchen"
          subtitle="Karahis, BBQ, rice and family platters."
        />
        <div className="mt-4 grid grid-cols-4 gap-2 sm:gap-3">
          {GALLERY_IMAGES.map((g, idx) => (
            <Reveal
              key={g.src}
              variant="photo"
              delay={(idx % 4) * 0.07}
              className="min-w-0"
            >
            <figure
              className="card-3d h-full overflow-hidden rounded-xl p-1"
            >
              <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-brand-cream">
                <Image
                  src={g.src}
                  alt={g.alt}
                  fill
                  sizes="(max-width: 640px) 25vw, 22vw"
                  className="object-cover transition duration-300 hover:scale-105"
                />
              </div>
            </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function LocationContactSection({
  address,
  phonePrimary,
  phoneSecondary,
  hours,
  whatsapp
}: {
  address?: string;
  phonePrimary?: string;
  phoneSecondary?: string | null;
  hours?: string;
  whatsapp?: string;
}) {
  const p1 = phonePrimary || BRAND.phonePrimaryTel;
  const p2 = phoneSecondary || BRAND.phoneSecondaryTel;
  return (
    <section id="location" className="bg-brand-red py-7 text-white sm:py-10">
      <div className="mx-auto grid max-w-site items-center gap-5 px-4 sm:px-6 lg:grid-cols-2 lg:gap-8">
        <Reveal variant="photo" className="min-w-0">
          <div className="overflow-hidden rounded-2xl bg-white shadow-md">
                    <div className="relative aspect-[16/9] w-full">
                      <Image
                        src="/images/restaurant/multan-road-building.jpg"
                        alt="Al Aziz Hotel red building on Multan Road Sahiwal"
                        fill
                        sizes="(max-width: 1024px) 100vw, 560px"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-1 px-3 py-2 text-brand-ink">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-brand-red">Al Aziz Hotel, Sahiwal</span>
                      <span className="text-[10px] font-semibold text-brand-muted">Family hospitality</span>
                    </div>
                  </div>
        </Reveal>

        <Reveal variant="up" delay={0.12} className="min-w-0">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-yellow">Location &amp; Contact</p>
          <h2 className="mt-1 font-serif text-2xl font-semibold leading-tight sm:text-3xl">
            A red-carpet welcome on Multan Road.
          </h2>

          <ul className="mt-4 space-y-2.5 text-xs sm:text-sm">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-yellow" />
              <div className="min-w-0">
                <p className="font-semibold">{address || BRAND.address}</p>
                <p dir="rtl" lang="ur" className="text-left font-urdu text-sm text-white/90">
                  {BRAND.addressUr}
                </p>
              </div>
            </li>
            <li className="flex flex-wrap items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-brand-yellow" aria-hidden="true" />
              <div className="flex flex-wrap gap-2 text-xs font-bold sm:text-sm">
                <a href={telHref(p1)} className="inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 text-white transition hover:bg-white hover:text-brand-red">{BRAND.phoneDisplay}</a>
                <a href={telHref(p2)} className="inline-flex min-h-[36px] items-center rounded-full bg-white/10 px-3 text-white transition hover:bg-white hover:text-brand-red">{BRAND.phoneSecondaryDisplay}</a>
              </div>
            </li>
            <li className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0 text-brand-yellow" />
              <span>{hours || BRAND.openingHours}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Store className="h-4 w-4 shrink-0 text-brand-yellow" />
              <span>Dine-in · Takeaway · Home delivery</span>
            </li>
          </ul>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <a
              href={BRAND.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-3d-yellow inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-brand-yellow px-4 text-xs font-extrabold text-brand-ink hover:bg-brand-yellow"
            >
              <MapPin className="h-3.5 w-3.5" /> Get Directions
            </a>
            <a
              href={`https://wa.me/${whatsapp || BRAND.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-3d-light inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white px-4 text-xs font-extrabold text-[#128c46] hover:bg-brand-cream"
            >
              <MessageCircleGreen className="h-3.5 w-3.5" /> WhatsApp Us
            </a>
          </div>
        </div>
        </Reveal>
      </div>
    </section>
  );
}

function MessageCircleGreen({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.82 14.12c-.25.7-1.45 1.33-2.02 1.42-.52.08-1.17.11-1.89-.12-.44-.14-1-.32-1.72-.63-3.03-1.31-5-4.36-5.16-4.56-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.6-.38.8-.38.2 0 .4 0 .58.01.18.01.43-.07.68.52.25.6.85 2.07.92 2.22.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.53-.15.15-.31.31-.13.61.18.3.79 1.3 1.69 2.11 1.16 1.03 2.14 1.35 2.44 1.5.3.15.48.13.65-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.68-.15.28.1 1.75.83 2.05.98.3.15.5.23.58.35.07.13.07.73-.18 1.43z" />
    </svg>
  );
}
