"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

type RevealVariant = "up" | "soft" | "fade" | "photo";

interface RevealProps {
  children: ReactNode;
  className?: string;
  variant?: RevealVariant;
  delay?: number;
  y?: number;
  duration?: number;
}

const VARIANT_CONFIG: Record<
  RevealVariant,
  { y: number; scale: number; duration: number }
> = {
  up: { y: 24, scale: 1, duration: 0.6 },
  soft: { y: 12, scale: 1, duration: 0.5 },
  fade: { y: 0, scale: 1, duration: 0.45 },
  photo: { y: 18, scale: 0.95, duration: 0.72 }
};

/**
 * Smooth once-only scroll-reveal wrapper.
 * Animates vertical `y` (or subtle scale <= 1 for photos) + opacity only, so it never
 * causes horizontal overflow, never re-triggers on scroll back, and respects
 * prefers-reduced-motion (renders immediately with no motion when reduced).
 */
export function Reveal({
  children,
  className,
  variant = "up",
  delay = 0,
  y,
  duration
}: RevealProps) {
  const reduceMotion = useReducedMotion();
  const config = VARIANT_CONFIG[variant];
  const initialY = y ?? config.y;
  const initialScale = config.scale;

  return (
    <motion.div
      className={className}
      initial={
        reduceMotion
          ? false
          : {
              opacity: 0,
              ...(initialY ? { y: initialY } : {}),
              ...(initialScale !== 1 ? { scale: initialScale } : {})
            }
      }
      whileInView={{ opacity: 1, y: 0, ...(initialScale !== 1 ? { scale: 1 } : {}) }}
      viewport={{ once: true, amount: 0.12 }}
      transition={
        reduceMotion
          ? { duration: 0 }
          : { duration: duration ?? config.duration, delay, ease: EASE_OUT }
      }
    >
      {children}
    </motion.div>
  );
}
