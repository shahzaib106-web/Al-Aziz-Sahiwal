"use client";

import { useState } from "react";
import Image from "next/image";
import { HeartHandshake, MapPin, MessageCircle, MessageSquare, Star } from "lucide-react";
import { BRAND } from "@/lib/constants/brand";
import { SectionHeading } from "@/components/ui/section-heading";
import { Reveal } from "@/components/ui/scroll-reveal";

const RATING_LABELS: Record<number, string> = {
  0: "Tap a star to rate your visit",
  1: "1 / 5 — We can do better",
  2: "2 / 5 — Room to improve",
  3: "3 / 5 — Nice meal",
  4: "4 / 5 — Really enjoyed it",
  5: "5 / 5 — Loved it!"
};

export function ReviewsSection({ whatsapp }: { whatsapp?: string }) {
  const [rating, setRating] = useState(0);
  const [name, setName] = useState("");
  const [dish, setDish] = useState("");
  const [message, setMessage] = useState("");

  const waDigits = (whatsapp || BRAND.whatsappNumber).replace(/\D/g, "");

  const reviewText = [
    "Assalam-o-Alaikum Al Aziz Restaurant Sahiwal!",
    rating > 0 ? `My rating: ${rating}/5` : "",
    dish.trim() ? `Dish tried: ${dish.trim()}` : "",
    name.trim() ? `Name: ${name.trim()}` : "",
    message.trim() ? `Review: ${message.trim()}` : "Sharing my feedback for your team."
  ]
    .filter(Boolean)
    .join("\n");

  const reviewWaUrl = `https://wa.me/${waDigits}?text=${encodeURIComponent(reviewText)}`;

  return (
    <section id="reviews" data-testid="reviews-section" className="bg-brand-cream py-7 sm:py-9">
      <div className="mx-auto max-w-site px-4 sm:px-6">
        <SectionHeading
          compact
          eyebrow="Guest Reviews"
          eyebrowUr="گاہکوں کی رائے"
          title="Loved Your Meal? Leave a Review."
          subtitle="We don’t post made-up testimonials. Your real feedback goes straight to our team on Multan Road."
        />

        <div className="mt-4 grid grid-cols-1 items-start gap-4 sm:gap-5 lg:grid-cols-2">
          <Reveal variant="soft" y={12} duration={0.5} className="min-w-0">
            <div className="card-3d rounded-2xl p-4 sm:p-5">
                        <fieldset>
                          <legend className="text-xs font-bold text-brand-ink sm:text-sm">How would you rate your visit?</legend>
                          <div className="mt-1.5 flex items-center gap-1" role="group" aria-label="Select star rating">
                            {[1, 2, 3, 4, 5].map((n) => {
                              const active = rating >= n;
                              return (
                                <button
                                  key={n}
                                  type="button"
                                  data-testid={`review-star-${n}`}
                                  aria-label={`Rate ${n} out of 5 stars`}
                                  aria-pressed={rating === n}
                                  onClick={() => setRating(n)}
                                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-cream transition hover:bg-brand-yellow/25"
                                >
                                  <Star
                                    className={`h-5 w-5 transition ${
                                      active ? "fill-[#f5c400] text-[#a87400]" : "fill-[#fff1c2] text-[#d8a112]"
                                    }`}
                                    aria-hidden="true"
                                  />
                                </button>
                              );
                            })}
                          </div>
                          <p data-testid="review-rating-label" aria-live="polite" className="mt-1 text-xs font-semibold text-brand-red">
                            {RATING_LABELS[rating] || RATING_LABELS[0]}
                          </p>
                        </fieldset>
            
                        <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                          <label className="block text-xs font-semibold text-brand-ink">
                            Name <span className="font-normal text-brand-muted">(optional)</span>
                            <input
                              type="text"
                              data-testid="review-name"
                              value={name}
                              onChange={(e) => setName(e.target.value)}
                              maxLength={60}
                              placeholder="Your name"
                              className="mt-1 min-h-[40px] w-full rounded-lg border border-brand-line bg-brand-cream/40 px-3 text-xs text-brand-ink outline-none focus:border-brand-red sm:text-sm"
                            />
                          </label>
                          <label className="block text-xs font-semibold text-brand-ink">
                            Dish <span className="font-normal text-brand-muted">(optional)</span>
                            <input
                              type="text"
                              data-testid="review-dish"
                              value={dish}
                              onChange={(e) => setDish(e.target.value)}
                              maxLength={90}
                              placeholder="e.g. Karahi"
                              className="mt-1 min-h-[40px] w-full rounded-lg border border-brand-line bg-brand-cream/40 px-3 text-xs text-brand-ink outline-none focus:border-brand-red sm:text-sm"
                            />
                          </label>
                        </div>
            
                        <label className="mt-2.5 block text-xs font-semibold text-brand-ink">
                          Your review
                          <textarea
                            data-testid="review-message"
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            rows={2}
                            maxLength={600}
                            placeholder="Taste, portions, service..."
                            className="mt-1 w-full rounded-lg border border-brand-line bg-brand-cream/40 px-3 py-2 text-xs leading-relaxed text-brand-ink outline-none focus:border-brand-red sm:text-sm"
                          />
                        </label>
            
                        <a
                          href={reviewWaUrl}
                          data-testid="review-send-whatsapp"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-3d-red mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-brand-red px-5 text-sm font-extrabold text-white hover:bg-brand-red-dark"
                        >
                          <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          Send Review on WhatsApp
                        </a>
            
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-brand-muted">
                          <span>WhatsApp <strong className="text-brand-ink">0319-6526413</strong> — you tap Send there.</span>
                          <a
                            href={BRAND.mapsUrl}
                            data-testid="review-google-link"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-brand-cream px-2.5 font-bold text-brand-red transition hover:bg-brand-red hover:text-white"
                          >
                            <MapPin className="h-3 w-3" aria-hidden="true" />
                            Google Maps
                          </a>
                        </div>
                      </div>
          </Reveal>

          <Reveal variant="soft" delay={0.1} className="min-w-0">
            <div className="flex flex-col gap-3">
                        <div className="relative h-32 w-full overflow-hidden rounded-2xl border border-brand-line bg-[#f8efe2] sm:h-40">
                          <Image
                            src="/images/restaurant/family-spread.webp"
                            alt="Fresh desi karahi and family food spread at Al Aziz Restaurant"
                            fill
                            sizes="(max-width: 1024px) 100vw, 560px"
                            className="object-cover"
                          />
                        </div>
            
                        <div className="grid grid-cols-2 gap-3">
                          <div className="card-3d rounded-2xl p-3 sm:p-4">
                            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-red/10 text-brand-red">
                              <MessageSquare className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <h3 className="mt-2 text-sm font-semibold text-brand-ink sm:text-base">Real Reviews Only</h3>
                            <p className="mt-1 text-xs leading-snug text-brand-muted">
                              No paid stars or fake quotes — real words from real guests.
                            </p>
                          </div>
            
                          <div className="rounded-2xl bg-brand-red p-3 text-white shadow-[0_4px_0_0_#7c070d] sm:p-4">
                            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-brand-yellow">
                              <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <h3 className="mt-2 text-sm font-semibold text-white sm:text-base">Read by Our Family</h3>
                            <p className="mt-1 text-xs leading-snug text-white/90">
                              Every message is read by our team in Sahiwal.
                            </p>
                          </div>
                        </div>
                      </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
