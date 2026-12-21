import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  eyebrow?: string;
  eyebrowUr?: string;
  title: string;
  subtitle?: string;
  align?: "left" | "center";
  dark?: boolean;
  className?: string;
}

export function SectionHeading({
  eyebrow,
  eyebrowUr,
  title,
  subtitle,
  align = "center",
  dark = false,
  className
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "max-w-3xl",
        align === "center" ? "mx-auto text-center" : "text-left",
        className
      )}
    >
      {eyebrow || eyebrowUr ? (
        <div
          className={cn(
            "mb-3 flex flex-wrap items-center gap-3",
            align === "center" ? "justify-center" : "justify-start"
          )}
        >
          {eyebrow ? (
            <span
              className={cn(
                "inline-flex items-center rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-[0.18em]",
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
                "font-urdu text-base",
                dark ? "text-brand-yellow/90" : "text-brand-red-dark"
              )}
            >
              {eyebrowUr}
            </span>
          ) : null}
        </div>
      ) : null}
      <h2
        className={cn(
          "font-serif text-3xl font-semibold leading-[1.12] tracking-tight sm:text-4xl lg:text-5xl",
          dark ? "text-white" : "text-brand-ink"
        )}
      >
        {title}
      </h2>
      {subtitle ? (
        <p className={cn("mt-4 text-base leading-relaxed sm:text-lg", dark ? "text-white/80" : "text-brand-muted")}>
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}
