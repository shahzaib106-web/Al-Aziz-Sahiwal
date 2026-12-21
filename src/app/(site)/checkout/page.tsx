import type { Metadata } from "next";
import { getPublicMenu } from "@/features/menu/data";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { SectionHeading } from "@/components/ui/section-heading";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout",
  description:
    "Complete your order from Al Aziz Restaurant Sahiwal for home delivery, takeaway or dine in. Your order is saved and confirmed on WhatsApp.",
  alternates: { canonical: "/checkout" },
  robots: { index: false, follow: true }
};

export default async function CheckoutPage() {
  const { settings } = await getPublicMenu();
  return (
    <section className="bg-brand-cream py-12 sm:py-16">
      <div className="mx-auto max-w-site px-4 sm:px-6">
        <SectionHeading
          eyebrow="Checkout"
          title="Complete Your Order"
          subtitle="Fill in your details below. We save your order first and then open WhatsApp so you can confirm directly with our restaurant."
          className="mb-10"
        />
        <CheckoutForm settings={settings} />
      </div>
    </section>
  );
}
