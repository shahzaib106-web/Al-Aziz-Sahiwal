import { Quote, Star } from "lucide-react";
import { SectionHeading } from "@/components/ui/section-heading";

interface TestimonialItem {
  name: string;
  context: string;
  quote: string;
}

const TESTIMONIALS: TestimonialItem[] = [
  {
    name: "Ayesha K.",
    context: "Family dine-in guest",
    quote: "The desi murgh karahi has real, rich flavor — tender chicken and fresh naan right from the tandoor."
  },
  {
    name: "Usman R.",
    context: "Karahi regular",
    quote: "Best karahi gravy on Multan Road. Thick, spicy and tastes homemade — our family orders every weekend."
  },
  {
    name: "Fatima S.",
    context: "Takeaway customer",
    quote: "The Special Malai Boti is soft, smoky and full of flavor. Packaging arrives hot and neatly packed."
  },
  {
    name: "Bilal M.",
    context: "Family platter guest",
    quote: "Clean family dining hall and friendly staff. Kids loved the biryani and freshly baked garlic naan."
  },
  {
    name: "Hina T.",
    context: "BBQ lover",
    quote: "Chicken kabab and seekh kebabs had proper charcoal smoke — not overcooked like many other places."
  },
  {
    name: "Kamran A.",
    context: "Home delivery guest",
    quote: "Ordered on WhatsApp and our food came fresh and on time. Honest portions and real desi taste."
  }
];

function TestimonialCard({ item, withTestId }: { item: TestimonialItem; withTestId: boolean }) {
  const initial = item.name.charAt(0).toUpperCase();
  return (
    <figure
      data-testid={withTestId ? "testimonial-card" : undefined}
      className="card-3d relative flex w-[260px] shrink-0 flex-col rounded-2xl p-4 sm:w-[300px]"
    >
      <div className="flex items-center justify-between">
        <div className="flex gap-0.5" aria-hidden="true">
          {[1, 2, 3, 4, 5].map((n) => (
            <Star key={n} className="h-3.5 w-3.5 fill-[#f5c400] text-[#e2b000]" />
          ))}
        </div>
        <Quote className="h-5 w-5 text-brand-red/20" aria-hidden="true" />
      </div>
      <blockquote className="mt-2.5 text-xs leading-relaxed text-brand-ink sm:text-[13px]">
        “{item.quote}”
      </blockquote>
      <figcaption className="mt-3 flex items-center gap-2.5 pt-2 border-t border-brand-line/70">
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#d9141d] to-[#7c070d] text-xs font-extrabold text-white shadow-[inset_0_2px_3px_rgba(255,255,255,0.35),0_3px_0_0_#5c0409]"
        >
          {initial}
        </span>
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-brand-ink sm:text-sm">{item.name}</p>
          <p className="text-[10px] font-medium text-brand-muted sm:text-[11px]">{item.context}</p>
        </div>
      </figcaption>
    </figure>
  );
}

export function TestimonialCarousel() {
  return (
    <section
      id="testimonials"
      data-testid="testimonial-section"
      aria-label="Customer testimonials carousel"
      className="overflow-hidden bg-brand-cream py-7 sm:py-9"
    >
      <div className="mx-auto max-w-site px-4 sm:px-6">
        <SectionHeading
          compact
          eyebrow="Testimonials"
          eyebrowUr="گاہکوں کے الفاظ"
          title="What Our Guests Say"
          subtitle="Warm feedback about our karahis, charcoal BBQ and family dining hall."
        />
      </div>

      <div
        data-testid="testimonial-viewport"
        className="mt-5 overflow-hidden px-3 py-2 [mask-image:linear-gradient(to_right,transparent_0%,black_7%,black_93%,transparent_100%)]"
      >
        <div data-testid="testimonial-track" className="testimonial-marquee-track flex w-max items-stretch">
          {[0, 1].map((groupIdx) => (
            <div
              key={groupIdx}
              aria-hidden={groupIdx === 1 ? "true" : undefined}
              className="flex items-stretch gap-4 pr-4"
            >
              {TESTIMONIALS.map((t) => (
                <TestimonialCard key={`${groupIdx}-${t.name}`} item={t} withTestId={groupIdx === 0} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
