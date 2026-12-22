import Image from "next/image";
import { SectionHeading } from "@/components/ui/section-heading";

interface PictorialPhoto {
  src: string;
  title: string;
  tag: string;
  alt: string;
}

const PICTORIAL_PHOTOS: PictorialPhoto[] = [
  {
    src: "/images/pictorial/friends-dining.webp",
    title: "Friends & laughter",
    tag: "Happy Guests",
    alt: "Friends laughing together around a restaurant table"
  },
  {
    src: "/images/pictorial/karahi-flames.webp",
    title: "Fresh off the flame",
    tag: "Kitchen",
    alt: "Chef tossing a pan over tall flames in a commercial kitchen"
  },
  {
    src: "/images/pictorial/warm-dining-hall.webp",
    title: "Warm dining spaces",
    tag: "Ambience",
    alt: "Warm restaurant dining hall with wooden tables and hanging lanterns"
  },
  {
    src: "/images/pictorial/family-dining.webp",
    title: "Family moments",
    tag: "Family",
    alt: "Multi-generational family smiling together around a restaurant table"
  },
  {
    src: "/images/pictorial/charcoal-bbq.webp",
    title: "Over hot coals",
    tag: "BBQ Grill",
    alt: "Kebabs sizzling on skewers over glowing charcoal coals"
  },
  {
    src: "/images/pictorial/desi-celebration.webp",
    title: "Gathered together",
    tag: "Together",
    alt: "Family and friends in traditional attire sharing a joyful meal together"
  },
  {
    src: "/images/pictorial/tandoor-oven.webp",
    title: "From the tandoor",
    tag: "Tandoor",
    alt: "Tandoor chef placing fresh bread into a hot clay oven"
  },
  {
    src: "/images/pictorial/booth-dining.webp",
    title: "Meals to share",
    tag: "Dine In",
    alt: "Family enjoying traditional food together at a cozy table"
  },
  {
    src: "/images/pictorial/bright-dining-room.webp",
    title: "Comfortable spaces",
    tag: "Dining",
    alt: "Bright welcoming restaurant dining room with warm lighting"
  },
  {
    src: "/images/pictorial/iftar-family.webp",
    title: "Loved ones together",
    tag: "Family",
    alt: "Family sharing food and blessings together around a table"
  },
  {
    src: "/images/pictorial/chef-kitchen.webp",
    title: "Prepared fresh",
    tag: "Kitchen",
    alt: "Chef preparing food carefully in a clean commercial kitchen"
  },
  {
    src: "/images/pictorial/grill-master.webp",
    title: "Over charcoal",
    tag: "Master Grill",
    alt: "Grill chef tending skewers over a glowing charcoal oven with rising smoke"
  }
];

function PictorialCard({ photo, withTestId }: { photo: PictorialPhoto; withTestId: boolean }) {
  return (
    <figure
      data-testid={withTestId ? "pictorial-card" : undefined}
      className="card-3d flex w-[260px] shrink-0 flex-col rounded-2xl p-2 sm:w-[300px] sm:p-2.5"
    >
      <div className="relative h-[205px] w-full overflow-hidden rounded-xl bg-brand-cream sm:h-[245px]">
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          loading="eager"
          data-testid={withTestId ? "pictorial-photo" : undefined}
          sizes="(max-width: 640px) 62vw, 22vw"
          className="object-cover"
        />
      </div>
      <figcaption className="flex items-center justify-between gap-2 px-1 pb-0.5 pt-2">
        <p className="min-w-0 whitespace-nowrap text-xs font-extrabold text-brand-ink sm:text-[13px]">
          {photo.title}
        </p>
        <span className="shrink-0 rounded-full bg-brand-cream px-2 py-0.5 text-[9px] font-bold text-brand-red sm:text-[10px]">
          {photo.tag}
        </span>
      </figcaption>
    </figure>
  );
}

export function PictorialSection() {
  return (
    <section
      id="pictorial-gallery"
      data-testid="pictorial-section"
      aria-label="Pictorial gallery carousel"
      className="overflow-hidden bg-brand-cream py-7 sm:py-9"
    >
      <div className="mx-auto max-w-site px-4 sm:px-6">
        <SectionHeading
          compact
          eyebrow="Life at Al Aziz"
          eyebrowUr="تصویری جھلک"
          title="A Taste in Pictures"
          subtitle="People, family moments, warm dining spaces and the craft behind our charcoal grills and tandoor."
        />
      </div>

      <div
        data-testid="pictorial-viewport"
        className="mt-5 overflow-hidden px-3 py-2 [mask-image:linear-gradient(to_right,transparent_0%,black_7%,black_93%,transparent_100%)]"
      >
        <div data-testid="pictorial-track" className="pictorial-marquee-track flex w-max items-stretch">
          {[0, 1].map((groupIdx) => (
            <div
              key={groupIdx}
              aria-hidden={groupIdx === 1 ? "true" : undefined}
              className="flex items-stretch gap-4 pr-4"
            >
              {PICTORIAL_PHOTOS.map((photo) => (
                <PictorialCard
                  key={`${groupIdx}-${photo.src}`}
                  photo={photo}
                  withTestId={groupIdx === 0}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
