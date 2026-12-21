import Image from "next/image";
import Link from "next/link";
import { Beef, Bike, Clock, Flame, Home, MapPin, Phone, ShoppingBag, Store, UtensilsCrossed } from "lucide-react";
import { BRAND } from "@/lib/constants/brand";
import { SectionHeading } from "@/components/ui/section-heading";
import { telHref } from "@/lib/utils";

export function OnlineOrderingSection() {
  const steps = [
    {
      icon: UtensilsCrossed,
      title: "1. Pick your dishes",
      text: "Choose Half, Full or Single portions directly from our real kitchen menu — never guesswork."
    },
    {
      icon: ShoppingBag,
      title: "2. Save your order",
      text: "Add instructions and checkout details. Your order is saved first with a unique AZ reference number."
    },
    {
      icon: Bike,
      title: "3. Confirm on WhatsApp",
      text: "Your order opens ready-formatted in WhatsApp. Our team replies on WhatsApp to confirm your order."
    }
  ];

  return (
    <section id="order-online" className="bg-brand-red-deep py-20 text-white sm:py-24">
      <div className="mx-auto max-w-site px-4 sm:px-6">
        <SectionHeading
          dark
          eyebrow="Online Ordering"
          eyebrowUr="آن لائن آرڈر کریں"
          title="Order Online in Three Simple Steps"
          subtitle="Home delivery, takeaway or dine in — order from home and confirm directly with our restaurant team on WhatsApp."
        />

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {steps.map((step) => (
            <div key={step.title} className="rounded-card border border-white/15 bg-white/10 p-7 backdrop-blur-sm">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-yellow text-brand-ink">
                <step.icon className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-5 font-serif text-2xl font-semibold text-white">{step.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-white/85">{step.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link
            href="/menu"
            className="inline-flex min-h-[50px] items-center gap-2 rounded-full bg-brand-yellow px-7 text-sm font-extrabold text-brand-ink transition hover:bg-white"
          >
            Start Your Order
          </Link>
          <Link
            href="/checkout"
            className="inline-flex min-h-[50px] items-center rounded-full border border-white/40 px-7 text-sm font-bold text-white transition hover:bg-white/10"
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
    <section id="our-story" className="bg-brand-cream py-20 sm:py-24">
      <div className="mx-auto grid max-w-site items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
        <div className="relative">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-panel shadow-brand">
            <Image
              src="/images/restaurant/family-spread.webp"
              alt="A family spread of karahis and breads from Al Aziz"
              fill
              sizes="(max-width: 1024px) 100vw, 600px"
              className="object-cover"
            />
          </div>
          <div className="mt-4 overflow-hidden rounded-2xl border border-brand-line bg-white p-3">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl">
              <Image
                src="/images/restaurant/multan-road-building.jpg"
                alt="Al Aziz Hotel building on Multan Road, Sahiwal"
                fill
                sizes="(max-width: 1024px) 100vw, 560px"
                className="object-cover"
              />
            </div>
            <p className="mt-2.5 px-2 pb-1 text-center text-xs font-bold uppercase tracking-wider text-brand-red-dark">
              Our Sahiwal home · Al Aziz Hotel, Multan Road
            </p>
          </div>
        </div>

        <div>
          <SectionHeading
            align="left"
            eyebrow="Our Story"
            eyebrowUr="ہماری کہانی"
            title="From Burewala to Sahiwal."
            subtitle="We are the famous desi murgh people — a family kitchen that built its name on honest, fragrant karahis."
          />

          <p dir="rtl" lang="ur" className="mt-6 font-urdu text-xl text-brand-red-deep sm:text-2xl">
            بوریوالہ اور چیچہ وطنی کی کامیابی کے بعد پہلی بار آپ کے شہر ساہیوال میں
          </p>

          <p className="mt-4 text-base leading-relaxed text-brand-muted">
            From the streets of Burewala to the family dining rooms of Chichawatni, our desi murgh has been cooked the way our guests love it: rich spices, slow-simmered gravies and charcoal smoke. Now, Sahiwal can enjoy the same recipes right on Multan Road — in our family dining hall or at home.
          </p>

          <ol className="mt-8 space-y-4" aria-label="Our journey">
            {BRAND.cities.map((city, idx) => (
              <li key={city.name} className="flex items-start gap-4 rounded-2xl border border-brand-line bg-white p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-red font-serif text-lg font-bold text-white">
                  {idx + 1}
                </span>
                <div>
                  <h3 className="font-serif text-lg font-semibold text-brand-ink">{city.name}</h3>
                  <p className="text-sm text-brand-muted">{city.note}</p>
                </div>
              </li>
            ))}
          </ol>

          <Link
            href="/about"
            className="mt-7 inline-flex min-h-[46px] items-center rounded-full border-2 border-brand-red px-6 text-sm font-bold text-brand-red transition hover:bg-brand-red hover:text-white"
          >
            Read More About Us
          </Link>
        </div>
      </div>
    </section>
  );
}

export function WhyChooseUsSection() {
  const perks = [
    {
      icon: Beef,
      title: "Real desi murgh",
      text: "Our name was built on it: karahi, shorba, Shinwari and Sulemani."
    },
    {
      icon: Home,
      title: "Family dining hall",
      text: "A spacious hall on Multan Road for families and gatherings."
    },
    {
      icon: Bike,
      title: "Home delivery",
      text: "Delivering happiness to your doorstep across Sahiwal."
    },
    {
      icon: Flame,
      title: "Charcoal & tandoor",
      text: "BBQ off the coals and naan straight from the tandoor."
    }
  ];

  return (
    <section id="why-us" className="bg-brand-sand/70 py-20 sm:py-24">
      <div className="mx-auto max-w-site px-4 sm:px-6">
        <SectionHeading
          eyebrow="Why Choose Us"
          title="Why Families Choose Al Aziz"
          subtitle="Quality ingredients, honest portions and the warmth of family dining on Multan Road."
        />
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {perks.map((p) => (
            <div key={p.title} className="rounded-card border border-brand-line bg-white p-6 shadow-card">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-red/10 text-brand-red">
                <p.icon className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-serif text-xl font-semibold text-brand-ink">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-brand-muted">{p.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const GALLERY_IMAGES = [
  { src: "/images/dishes/desi-karahi.webp", alt: "Al Aziz special desi murgh karahi" },
  { src: "/images/dishes/mutton-karahi.webp", alt: "Mutton karahi garnished with fresh ginger and green chilli" },
  { src: "/images/restaurant/family-spread.webp", alt: "Family dining spread with karahis and naan" },
  { src: "/images/dishes/seekh-kabab.webp", alt: "Grilled chicken seekh kababs" },
  { src: "/images/dishes/biryani-photo.webp", alt: "Chicken biryani in a clay handi" },
  { src: "/images/dishes/malai-boti.webp", alt: "Creamy malai boti skewers with raita" },
  { src: "/images/dishes/pakora.webp", alt: "Crispy golden chicken pakoras" },
  { src: "/images/dishes/kheer.webp", alt: "Kheer dessert served in a bowl" }
];

export function GallerySection() {
  return (
    <section id="gallery" className="bg-brand-cream py-20 sm:py-24">
      <div className="mx-auto max-w-site px-4 sm:px-6">
        <SectionHeading
          eyebrow="Gallery"
          eyebrowUr="گیلری"
          title="Fresh from Our Kitchen & Dining Hall"
          subtitle="A look at the karahis, charcoal grills, rice and family platters served at Al Aziz."
        />
        <div className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
          {GALLERY_IMAGES.map((g) => (
            <figure
              key={g.src}
              className="relative aspect-square overflow-hidden rounded-2xl border border-brand-line bg-white shadow-sm"
            >
              <Image
                src={g.src}
                alt={g.alt}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className="object-cover transition duration-300 hover:scale-105"
              />
            </figure>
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
    <section id="location" className="bg-brand-red py-20 text-white sm:py-24">
      <div className="mx-auto grid max-w-site items-center gap-10 px-4 sm:px-6 lg:grid-cols-2">
        <div className="overflow-hidden rounded-panel bg-white shadow-2xl">
          <div className="relative aspect-[16/11] w-full">
            <Image
              src="/images/restaurant/multan-road-building.jpg"
              alt="Al Aziz Hotel red building on Multan Road Sahiwal"
              fill
              sizes="(max-width: 1024px) 100vw, 600px"
              className="object-cover"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-brand-ink">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-red">Al Aziz Hotel, Sahiwal</span>
            <span className="text-xs font-semibold text-brand-muted">Red-carpet family hospitality</span>
          </div>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-yellow">Location &amp; Contact</p>
          <h2 className="mt-2 font-serif text-3xl font-semibold leading-tight sm:text-5xl">
            A red-carpet welcome on Multan Road.
          </h2>

          <ul className="mt-7 space-y-4 text-sm sm:text-base">
            <li className="flex items-start gap-3">
              <MapPin className="mt-1 h-5 w-5 shrink-0 text-brand-yellow" />
              <div>
                <p className="font-semibold">{address || BRAND.address}</p>
                <p dir="rtl" lang="ur" className="font-urdu text-base text-white/90">
                  {BRAND.addressUr}
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <Phone className="mt-1 h-5 w-5 shrink-0 text-brand-yellow" />
              <div className="flex flex-wrap gap-4 font-bold">
                <a href={telHref(p1)} className="hover:text-brand-yellow">{BRAND.phoneDisplay}</a>
                <a href={telHref(p2)} className="hover:text-brand-yellow">{BRAND.phoneSecondaryDisplay}</a>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <Clock className="mt-1 h-5 w-5 shrink-0 text-brand-yellow" />
              <span>{hours || BRAND.openingHours}</span>
            </li>
            <li className="flex items-start gap-3">
              <Store className="mt-1 h-5 w-5 shrink-0 text-brand-yellow" />
              <span>Dine-in family hall · Takeaway · Home delivery across Sahiwal</span>
            </li>
          </ul>

          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href={BRAND.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-brand-yellow px-6 text-sm font-extrabold text-brand-ink transition hover:bg-white"
            >
              <MapPin className="h-4 w-4" /> Get Directions
            </a>
            <a
              href={`https://wa.me/${whatsapp || BRAND.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[48px] items-center rounded-full border border-white/60 px-6 text-sm font-bold text-white transition hover:bg-white/10"
            >
              WhatsApp Us
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
