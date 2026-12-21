"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Flame, MapPin, Phone, ShoppingBag } from "lucide-react";
import { BRAND } from "@/lib/constants/brand";
import { telHref } from "@/lib/utils";
import type { MenuItem } from "@/types/menu";
import heroConfig from "@/data/hero-slides.json";

const AUTO_SLIDE_MS = 5500;

interface HeroSlide {
  dish: MenuItem;
  image: string;
}

export function HeroSection({ items }: { items: MenuItem[] }) {
  const reduceMotion = useReducedMotion();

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

  const safeIndex = slides.length > 0 ? slideIndex % slides.length : 0;
  const activeDish = slides.length > 0 ? slides[safeIndex].dish : null;
  const activeImage = slides.length > 0 ? slides[safeIndex].image : "/images/hero/karahi.webp";

  useEffect(() => {
    const onVisibility = () => setPageHidden(document.visibilityState !== "visible");
    document.addEventListener("visibilitychange", onVisibility);
    onVisibility();
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const autoStopped = Boolean(reduceMotion) || userPaused || pageHidden || slides.length <= 1;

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
      className="relative overflow-hidden bg-gradient-to-b from-[#fff3df] to-brand-cream pb-5 pt-5 sm:pt-7"
    >
      <div className="mx-auto grid max-w-site grid-cols-1 items-center gap-5 px-4 sm:px-6 lg:grid-cols-[minmax(0,1.06fr)_minmax(0,0.94fr)] lg:gap-8">
        <div className="min-w-0">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-0.5 rounded-full border border-brand-red/15 bg-white px-3 py-1 text-[10px] font-bold text-brand-red sm:text-[11px]"
          >
            <Flame className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="uppercase tracking-wide">Famous Desi Murgh Specialists</span>
            <span dir="rtl" lang="ur" className="font-urdu text-xs text-brand-red-deep">
              {BRAND.ribbonUr}
            </span>
          </motion.div>

          <motion.p
            dir="rtl"
            lang="ur"
            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.04 }}
            className="mt-2 font-urdu text-lg text-brand-red-deep sm:text-2xl"
            style={{ textAlign: "left" }}
          >
            {BRAND.taglineUr}
          </motion.p>

          <motion.h1
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.07 }}
            className="mt-1 font-serif text-[1.85rem] font-semibold leading-[1.12] tracking-tight text-brand-ink min-[380px]:text-[2rem] sm:text-4xl lg:text-[2.8rem]"
          >
            The famous <span className="text-brand-red">desi murgh</span> people, now in Sahiwal.
          </motion.h1>

          <motion.p
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="mt-2.5 max-w-lg text-sm leading-snug text-brand-muted sm:text-base"
          >
            Rich karahis, smoky charcoal BBQ and fresh tandoor breads — from Burewala and Chichawatni to Multan Road, Sahiwal.
          </motion.p>

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.13 }}
            className="mt-4 flex flex-wrap items-center gap-2.5"
          >
            <Link
              href="/menu"
              data-testid="hero-order-online"
              className="btn-3d-red inline-flex min-h-[48px] items-center gap-2 rounded-full bg-brand-red px-5 text-sm font-extrabold text-white hover:bg-brand-red-dark sm:px-7 sm:text-base"
            >
              <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
              Order Online
            </Link>
            <a
              href={telHref(BRAND.phonePrimaryTel)}
              data-testid="hero-call-now"
              className="btn-3d-light inline-flex min-h-[48px] items-center gap-2 rounded-full border-2 border-brand-ink bg-white px-4 text-sm font-bold text-brand-ink hover:border-brand-red hover:text-brand-red sm:px-6"
            >
              <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Call Now</span>
              <span className="hidden min-[410px]:inline"> · {BRAND.phoneDisplay}</span>
            </a>
          </motion.div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-brand-muted">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-brand-red" aria-hidden="true" /> Multan Road, Sahiwal
            </span>
            <span>Open daily · 12:00 PM – 12:00 AM</span>
          </div>
        </div>

        {/* Cardless stage — floating images only, tighter footprint. */}
        <div
          className="relative mx-auto w-full max-w-[230px] min-[380px]:max-w-[270px] sm:max-w-[390px] min-w-0"
          onMouseEnter={() => setUserPaused(true)}
          onMouseLeave={() => setUserPaused(false)}
          onFocusCapture={() => setUserPaused(true)}
          onBlurCapture={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setUserPaused(false);
            }
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-6 rounded-full bg-[radial-gradient(circle_at_50%_48%,rgba(246,200,60,0.26)_0%,rgba(224,38,31,0.08)_50%,transparent_75%)]"
          />

          <div
            data-testid="hero-slideshow"
            data-active-index={String(safeIndex)}
            data-slide-count={String(slides.length)}
            aria-roledescription="carousel"
            aria-label="Signature dishes slideshow"
            className="relative z-10 aspect-square w-full"
          >
            <div
              aria-hidden="true"
              className="hero-ground-shadow hero-ground-shadow-anim pointer-events-none absolute bottom-[7%] left-1/2 h-12 w-[62%] -translate-x-1/2 rounded-full"
            />
            <AnimatePresence initial={false} mode="sync">
              {activeDish ? (
                <motion.div
                  key={activeDish.id}
                  data-testid="hero-active-slide"
                  data-dish-id={activeDish.id}
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
                  transition={{ duration: reduceMotion ? 0.2 : 0.6, ease: "easeOut" }}
                  className="absolute inset-0"
                >
                  <div className="hero-3d-float-anim relative h-full w-full">
                    <Image
                      src={activeImage}
                      alt={activeDish.nameEn}
                      fill
                      priority
                      sizes="(max-width: 640px) 65vw, 400px"
                      className="object-contain"
                    />
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>

          {slides.length > 1 ? (
            <div className="relative z-10 mt-0.5 flex items-center justify-between gap-2 px-1 sm:px-4">
              <button
                type="button"
                data-testid="hero-prev"
                aria-label="Previous dish"
                onClick={goPrev}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-brand-red/20 bg-white/85 text-brand-ink transition hover:border-brand-red hover:text-brand-red"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="flex items-center justify-center" role="group" aria-label="Slideshow slides">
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
                      className="inline-flex h-10 min-w-[28px] items-center justify-center"
                    >
                      <span
                        aria-hidden="true"
                        className={`block h-2 rounded-full transition-all duration-300 ${
                          isActive ? "w-7 bg-brand-red" : "w-2 bg-brand-red/25 hover:bg-brand-red/50"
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
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-brand-red/20 bg-white/85 text-brand-ink transition hover:border-brand-red hover:text-brand-red"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
