import Image from "next/image";
import Link from "next/link";
import { Camera, Images } from "lucide-react";
import { SectionHeading } from "@/components/ui/section-heading";

const PICTORIAL_PHOTOS = [
  {
    src: "/images/dishes/desi-karahi.webp",
    title: "Desi Karahi",
    alt: "Fresh desi murgh karahi garnished with ginger and green chilli",
    href: "/menu?category=desi"
  },
  {
    src: "/images/dishes/malai-boti.webp",
    title: "Malai Boti",
    alt: "Creamy smoky chicken malai boti skewers",
    href: "/menu?category=bbq"
  },
  {
    src: "/images/dishes/biryani-photo.webp",
    title: "Biryani",
    alt: "Chicken biryani served in a traditional clay handi",
    href: "/menu?category=rice"
  },
  {
    src: "/images/dishes/seekh-kabab.webp",
    title: "Chicken Kabab",
    alt: "Charcoal grilled seekh chicken kababs",
    href: "/menu?category=bbq"
  },
  {
    src: "/images/dishes/naan-photo.webp",
    title: "Fresh Naan",
    alt: "Fresh tandoor naan bread brushed with butter",
    href: "/menu?category=tandoor"
  },
  {
    src: "/images/restaurant/family-spread.webp",
    title: "Family Feast",
    alt: "Full family dining spread of karahis, BBQ and naan at Al Aziz",
    href: "/about#gallery"
  }
];

export function PictorialSection() {
  return (
    <section
      id="pictorial-gallery"
      data-testid="pictorial-section"
      aria-label="Pictorial food gallery"
      className="bg-brand-cream py-6 sm:py-8"
    >
      <div className="mx-auto max-w-site px-4 sm:px-6">
        <SectionHeading
          compact
          eyebrow="Pictorial"
          eyebrowUr="تصویری جھلک"
          title="A Taste in Pictures"
          subtitle="Fresh karahis, smoky charcoal BBQ, handi biryani and tandoor breads from our kitchen."
        />

        <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-6 sm:gap-4">
          {PICTORIAL_PHOTOS.map((photo) => (
            <Link
              key={photo.src}
              href={photo.href}
              className="card-3d group block min-w-0 rounded-xl p-1.5 sm:p-2"
              aria-label={`${photo.title} — view menu`}
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-brand-cream">
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  data-testid="pictorial-photo"
                  sizes="(max-width: 640px) 30vw, 190px"
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
              </div>
              <p className="truncate py-1.5 text-center text-[10px] font-extrabold text-brand-ink sm:py-2 sm:text-xs">
                {photo.title}
              </p>
            </Link>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            href="/about#gallery"
            className="btn-3d-red inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-brand-red px-4 text-xs font-extrabold text-white hover:bg-brand-red-dark"
          >
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            Full Gallery
          </Link>
          <Link
            href="/menu"
            className="btn-3d-light inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-2 border-brand-ink bg-white px-4 text-xs font-extrabold text-brand-ink hover:border-brand-red hover:text-brand-red"
          >
            <Images className="h-3.5 w-3.5 text-brand-red" aria-hidden="true" />
            All 68 Dish Photos
          </Link>
        </div>
      </div>
    </section>
  );
}
