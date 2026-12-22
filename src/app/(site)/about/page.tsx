import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/constants/brand";
import { GallerySection, StorySection, WhyChooseUsSection } from "@/components/home/home-sections";
import { SectionHeading } from "@/components/ui/section-heading";
import { Reveal } from "@/components/ui/scroll-reveal";

export const metadata: Metadata = {
  title: "Our Story — From Burewala to Sahiwal",
  description:
    "The story of Al Aziz Restaurant Sahiwal: famous desi murgh from Burewala and Chichawatni, now serving families on Multan Road, Sahiwal.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "Our Story | Al Aziz Restaurant Sahiwal",
    description: "From Burewala and Chichawatni to Sahiwal — the famous desi murgh people.",
    url: "/about"
  }
};

export default function AboutPage() {
  return (
    <>
      <section className="bg-brand-red-deep py-7 text-white sm:py-9">
        <div className="mx-auto max-w-site px-4 sm:px-6">
          <SectionHeading
            as="h1"
            compact
            dark
            eyebrow="About Us"
            eyebrowUr={BRAND.taglineUr}
            title="The famous desi murgh people."
            subtitle="Burewala, Chichawatni and now Sahiwal — one family recipe tradition carried from city to city."
          />
        </div>
      </section>

      <StorySection />
      <WhyChooseUsSection />
      <GallerySection />

      <section className="bg-white py-7 text-center">
        <Reveal variant="up">
          <div className="mx-auto max-w-2xl px-4">
                    <h2 className="font-serif text-2xl font-semibold text-brand-ink">Come hungry, leave family.</h2>
                    <p className="mt-2 text-sm text-brand-muted">
                      Visit our family dining hall on Multan Road or order karahi and BBQ straight to your home.
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-3">
                      <Link
                        href="/menu"
                        className="btn-3d-red inline-flex min-h-[44px] items-center rounded-full bg-brand-red px-7 text-sm font-bold text-white hover:bg-brand-red-dark"
                      >
                        View Full Menu &amp; Order
                      </Link>
                      <Link
                        href="/visit"
                        className="btn-3d-light inline-flex min-h-[44px] items-center rounded-full border-2 border-brand-red bg-white px-7 text-sm font-bold text-brand-red hover:border-brand-red"
                      >
                        Visit Us
                      </Link>
                    </div>
                  </div>
        </Reveal>
      </section>
    </>
  );
}
