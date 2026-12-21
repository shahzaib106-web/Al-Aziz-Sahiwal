"use client";

import { MessageCircle } from "lucide-react";
import { useCartStore } from "@/features/cart/store";
import { useHydrated } from "@/hooks/use-hydrated";
import { BRAND } from "@/lib/constants/brand";

export function FloatingWhatsApp({ whatsapp }: { whatsapp?: string }) {
  const count = useCartStore((s) => s.items.reduce((sum, i) => sum + i.quantity, 0));
  const cartOpen = useCartStore((s) => s.isOpen);
  const hydrated = useHydrated();

  if (cartOpen) return null;

  const showMobileCartBar = hydrated && count > 0;
  const phone = (whatsapp || BRAND.whatsappNumber).replace(/\D/g, "");
  const text = encodeURIComponent("Assalam-o-Alaikum Al Aziz Restaurant! I have a question about your menu.");

  return (
    <a
      href={`https://wa.me/${phone}?text=${text}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Al Aziz on WhatsApp"
      data-testid="floating-whatsapp-button"
      className={`fixed right-3 z-20 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#25d366] text-white shadow-lg ring-4 ring-white/80 transition hover:scale-105 md:bottom-5 md:right-5 ${
        showMobileCartBar ? "bottom-[92px]" : "bottom-4"
      }`}
    >
      <MessageCircle className="h-6 w-6" aria-hidden="true" />
    </a>
  );
}
