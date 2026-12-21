"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Flame, MapPin, Phone, ShoppingBag } from "lucide-react";
import { BRAND } from "@/lib/constants/brand";
import { telHref } from "@/lib/utils";
import { formatPkr, portionLabel } from "@/lib/pricing/pricing";
import type { MenuItem } from "@/types/menu";
import heroConfig from "@/data/hero-slides.json";
import { DishDialog } from "@/components/menu/dish-dialog";

const AUTO_SLIDE_MS = 5500;

interface HeroSlide {
  dish: MenuItem;
  image: string;
}

export function HeroSection({ items }: { items: MenuItem[] }) {
  const reduceMotion = useReducedMotion();

  // 5 curated reference hero dishes (plus any extra configured slides), all real menu items
  // with their reference hero cutout images. Fallback fills from featured dishes only if a
  // configured item is no longer available — never fabricating dishes or prices.
  const slides: HeroSlide[] = useMemo(() => {
    const result: HeroSlide[] = [];
    const usedIds = new Set<string>();

    for (const entry of heroConfig) {
      const dish = items.find((i) => i.id === entry.dishId);
      if (dish && !usedIds.has(dish.id)) {
        result.push({ dish, image: entry.image });
        usedIds.add(dish.id);
      }
    }

    if (result.length < 5) {
      for (const dish of items) {
        if (result.length >= 5) break;
        if (dish.isFeatured && !usedIds.has(dish.id) && dish.imageUrl) {
          result.push({ dish, image: dish.imageUrl });
          usedIds.add(dish.id);
        }
      }
    }
    return result;
  }, [items]);

  const [slideIndex, setSlideIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [pageHidden, setPageHidden] = useState(false);
  const [selectedDish, setSelectedDish] = useState<MenuItem | null>(null);

  const safeIndex = slides.length > 0 ? slideIndex % slides.length : 0;
  const active = slides.length > 0 ? slides[safeIndex] : null;
  const activeDish = active?.dish;

  useEffect(() => {
    const onVisibility = () => setPageHidden(document.visibilityState !== "visible");
    document.addEventListener("visibilitychange", onVisibility);
    onVisibility();
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const autoStopped =
    Boolean(reduceMotion) || userPaused || pageHidden || Boolean(selectedDish) || slides.length <= 1;

  useEffect(() => {
    if (autoStopped) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % slides.length);
    }, AUTO_SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [autoStopped, slides.length]);

  const goPrev = () => {
    if (slides.length === 0) return;
    setSlideIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const goNext = () => {
    if (slides.length === 0) return;
    setSlideIndex((prev) => (prev + 1) % slides.length);
  };

  return (
    <section
      data-testid="hero-section"
      className="relative overflow-hidden bg-gradient-to-b from-[#fff3df] via-brand-cream to-brand-cream pb-14 pt-8 sm:pt-14 lg:pb-20"
    >
      <div className="mx-auto grid max-w-site grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)] lg:gap-14">
        <div className="min-w-0">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="inline-flex max-w-full flex-wrap items-center gap-x-2.5 gap-y-1 rounded-full border border-brand-red/20 bg-white px-4 py-1.5 text-[11px] font-bold text-brand-red shadow-sm sm:text-xs"
          >
            <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="uppercase tracking-wider">Famous Desi Murgh Specialists</span>
            <span dir="rtl" lang="ur" className="font-urdu text-sm text-brand-red-deep">
              {BRAND.ribbonUr}
            </span>
          </motion.div>

          <motion.p
            dir="rtl"
            lang="ur"
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.05 }}
            className="mt-4 font-urdu text-xl text-brand-red-deep sm:text-3xl"
            style={{ textAlign: "left" }}
          >
            {BRAND.taglineUr}
          </motion.p>

          <motion.h1
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.09 }}
            className="mt-2 font-serif text-[2.1rem] font-semibold leading-[1.1] tracking-tight text-brand-ink min-[380px]:text-4xl sm:text-5xl lg:text-[3.85rem]"
          >
            The famous <span className="text-brand-red">desi murgh</span> people, now in Sahiwal.
          </motion.h1>

          <motion.p
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="mt-5 max-w-xl text-base leading-relaxed text-brand-muted sm:text-lg"
          >
            Rich, slow-simmered karahis, smoky charcoal BBQ and fresh tandoor breads — from the kitchen that earned its name in Burewala and Chichawatni, now on Multan Road.
          </motion.p>

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <Link
              href="/menu"
              data-testid="hero-order-online"
              className="inline-flex min-h-[54px] max-w-full items-center gap-2.5 rounded-full bg-brand-red px-6 text-base font-extrabold text-white shadow-brand transition hover:bg-brand-red-dark sm:px-8"
            >
              <ShoppingBag className="h-5 w-5 shrink-0" aria-hidden="true" />
              Order Online
            </Link>
            <a
              href={telHref(BRAND.phonePrimaryTel)}
              data-testid="hero-call-now"
              className="inline-flex min-h-[54px] max-w-full items-center gap-2 rounded-full border-2 border-brand-ink bg-white px-4 text-sm font-bold text-brand-ink transition hover:border-brand-red hover:text-brand-red sm:gap-2.5 sm:px-7 sm:text-base"
            >
              <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />
              Call Now · {BRAND.phoneDisplay}
            </a>
          </motion.div>

          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-brand-muted sm:text-sm">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-brand-red" aria-hidden="true" /> Multan Road, Sahiwal
            </span>
            <span>Open daily · 12:00 PM – 12:00 AM</span>
          </div>
        </div>

        <div
          className="relative mx-auto w-full max-w-[520px] min-w-0"
          onMouseEnter={() => setUserPaused(true)}
          onMouseLeave={() => setUserPaused(false)}
          onFocusCapture={() => setUserPaused(true)}
          onBlurCapture={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setUserPaused(false);
            }
          }}
        >
          <div className="relative rounded-[32px] border border-brand-line bg-[#f8efe2] p-4 shadow-brand sm:p-6">
            <div
              data-testid="hero-slideshow"
              data-active-index={String(safeIndex)}
              data-slide-count={String(slides.length)}
              aria-roledescription="carousel"
              aria-label="Signature dishes slideshow"
              className="relative aspect-square w-full"
            >
              {slides.length > 0 ? (
                <AnimatePresence initial={false} mode="sync">
                  {activeDish ? (
                    <motion.div
                      key={activeDish.id}
                      data-testid="hero-active-slide"
                      data-dish-id={activeDish.id}
                      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 1.03 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
                      transition={{ duration: reduceMotion ? 0.2 : 0.65, ease: "easeOut" }}
                      className="absolute inset-0"
                    >
                      <Image
                        src={active?.image || "/images/hero/karahi.webp"}
                        alt={activeDish.nameEn}
                        fill
                        priority
                        sizes="(max-width: 640px) 85vw, 460px"
                        className="object-contain [filter:drop-shadow(0_26px_28px_rgba(70,18,10,0.22))]"
                      />
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              ) : null}
            </div>

            {activeDish ? (
              <div className="mt-3 flex min-h-[92px] items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 shadow-sm">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-serif text-base font-semibold text-brand-ink sm:text-xl">
                    {activeDish.nameEn}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-brand-muted">
                    {activeDish.prices.map((p) => `${portionLabel(p.portion)} ${formatPkr(p.pricePkr)}`).join(" · ")}
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="hero-add-dish"
                  onClick={() => setSelectedDish(activeDish)}
                  className="inline-flex min-h-[44px] shrink-0 items-center rounded-full bg-brand-red px-4 text-sm font-bold text-white transition hover:bg-brand-red-dark sm:px-5"
                >
                  Order
                </button>
              </div>
            ) : null}
          </div>

          {/* Minimal controls below hero: arrows + clean dots only (no dish-name text buttons). */}
          {slides.length > 1 ? (
            <div className="mt-4 flex items-center justify-between gap-3 px-1">
              <button
                type="button"
                data-testid="hero-prev"
                aria-label="Previous dish"
                onClick={goPrev}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-brand-line bg-white text-brand-ink shadow-sm transition hover:border-brand-red hover:text-brand-red"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>

              <div className="flex items-center justify-center gap-1" role="group" aria-label="Slideshow slides">
                {slides.map((s, idx) => {
                  const isActive = idx === safeIndex;
                  return (
                    <button
                      key={s.dish.id}
                      type="button"
                      data-testid={`hero-dot-${idx}`}
                      data-dish-id={s.dish.id}
                      aria-label={`Show dish ${idx + 1}`}
                      aria-pressed={isActive}
                      onClick={() => setSlideIndex(idx)}
                      className="inline-flex h-11 min-w-[32px] items-center justify-center"
                    >
                      <span
                        aria-hidden="true"
                        className={`block h-2.5 rounded-full transition-all duration-300 ${
                          isActive ? "w-8 bg-brand-red" : "w-2.5 bg-brand-red/25 hover:bg-brand-red/50"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                data-testid="hero-next"
                aria-label="Next dish"
                onClick={goNext}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-brand-line bg-white text-brand-ink shadow-sm transition hover:border-brand-red hover:text-brand-red"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {selectedDish ? <DishDialog item={selectedDish} onClose={() => setSelectedDish(null)} /> : null}
    </section>
  );
}
