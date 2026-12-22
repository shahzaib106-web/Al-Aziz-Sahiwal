import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Reveal } from "@/components/ui/scroll-reveal";

interface SectionHeadingProps {
  eyebrow?: string;
  eyebrowUr?: string;
  title: string;
  subtitle?: string;
  align?: "left" | "center";
  dark?: boolean;
  compact?: boolean;
  as?: "h1" | "h2";
  className?: string;
  animate?: boolean;
}

export function SectionHeading({
  eyebrow,
  eyebrowUr,
  title,
  subtitle,
  align = "center",
  dark = false,
  compact = false,
  as: Tag = "h2",
  className,
  animate = true
}: SectionHeadingProps) {
  const content: ReactNode = (
    <>
      {eyebrow || eyebrowUr ? (
        <div
          className={cn(
            "flex flex-wrap items-center gap-2",
            compact ? "mb-1.5" : "mb-3 gap-3",
            align === "center" ? "justify-center" : "justify-start"
          )}
        >
          {eyebrow ? (
            <span
              className={cn(
                "inline-flex items-center rounded-full font-bold uppercase",
                compact ? "px-2.5 py-0.5 text-[10px] tracking-[0.12em]" : "px-3.5 py-1 text-xs tracking-[0.18em]",
                dark
                  ? "bg-white/10 text-brand-yellow"
                  : "bg-brand-red/10 text-brand-red-dark"
              )}
            >
              {eyebrow}
            </span>
          ) : null}
          {eyebrowUr ? (
            <span
              dir="rtl"
              lang="ur"
              className={cn(
                "font-urdu",
                compact ? "text-xs sm:text-sm" : "text-base",
                dark ? "text-brand-yellow/90" : "text-brand-red-dark"
              )}
            >
              {eyebrowUr}
            </span>
          ) : null}
        </div>
      ) : null}
      <Tag
        className={cn(
          "font-serif font-semibold tracking-tight",
          compact ? "text-xl leading-[1.18] sm:text-3xl" : "text-3xl leading-[1.12] sm:text-4xl lg:text-5xl",
          dark ? "text-white" : "text-brand-ink"
        )}
      >
        {title}
      </Tag>
      {subtitle ? (
        <p
          className={cn(
            compact ? "mt-1.5 text-xs leading-snug sm:text-sm" : "mt-4 text-base leading-relaxed sm:text-lg",
            dark ? "text-white/80" : "text-brand-muted"
          )}
        >
          {subtitle}
        </p>
      ) : null}
    </>
  );

  const classes = cn(
    compact ? "max-w-2xl" : "max-w-3xl",
    align === "center" ? "mx-auto text-center" : "text-left",
    className
  );

  if (!animate) {
    return <div className={classes}>{content}</div>;
  }

  return (
    <Reveal variant="soft" y={14} duration={0.55} className={classes}>
      {content}
    </Reveal>
  );
}
