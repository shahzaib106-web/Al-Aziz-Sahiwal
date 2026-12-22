"use client";

import { usePathname } from "next/navigation";
import { useCartStore } from "@/features/cart/store";
import { useHydrated } from "@/hooks/use-hydrated";
import { BRAND } from "@/lib/constants/brand";

export function FloatingWhatsApp({ whatsapp }: { whatsapp?: string }) {
  const pathname = usePathname();
  const count = useCartStore((s) => s.items.reduce((sum, i) => sum + i.quantity, 0));
  const cartOpen = useCartStore((s) => s.isOpen);
  const hydrated = useHydrated();

  // Keep checkout form inputs and menu Order buttons unobstructed by a floating bubble.
  const hiddenRoute =
    pathname === "/checkout" ||
    pathname.startsWith("/checkout/") ||
    pathname === "/menu" ||
    pathname.startsWith("/menu/");

  if (cartOpen || hiddenRoute) return null;

  const showMobileCartBar = hydrated && count > 0;
  const phone = (whatsapp || BRAND.whatsappNumber).replace(/\D/g, "");
  const text = encodeURIComponent("Assalam-o-Alaikum! I have a question about your menu.");

  return (
    <a
      href={`https://wa.me/${phone}?text=${text}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Al Aziz on WhatsApp"
      data-testid="floating-whatsapp-button"
      className={`btn-3d-green fixed right-3 z-20 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#25d366] text-white hover:bg-[#20bd5a] md:bottom-5 md:right-5 ${
        showMobileCartBar ? "bottom-[86px]" : "bottom-4"
      }`}
    >
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6" aria-hidden="true">
        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.82 14.12c-.25.7-1.45 1.33-2.02 1.42-.52.08-1.17.11-1.89-.12-.44-.14-1-.32-1.72-.63-3.03-1.31-5-4.36-5.16-4.56-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.6-.38.8-.38.2 0 .4 0 .58.01.18.01.43-.07.68.52.25.6.85 2.07.92 2.22.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.53-.15.15-.31.31-.13.61.18.3.79 1.3 1.69 2.11 1.16 1.03 2.14 1.35 2.44 1.5.3.15.48.13.65-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.68-.15.28.1 1.75.83 2.05.98.3.15.5.23.58.35.07.13.07.73-.18 1.43z" />
      </svg>
    </a>
  );
}
