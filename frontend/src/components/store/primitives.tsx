"use client";

import { ProductArt } from "./ProductArt";
import { mediaUrl } from "@/lib/api";
import { cn } from "@/lib/cn";
import { discountPercent, formatPrice, formatSecondary } from "@/lib/format";
import { useReveal } from "@/lib/hooks";
import { useSettings } from "@/lib/queries";

/** Fades/slides children in when scrolled into view. */
export function Reveal({
  children,
  delay = 0,
  className,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "section" | "li" | "article";
}) {
  const ref = useReveal<HTMLElement>();
  return (
    <Tag
      ref={ref as unknown as React.Ref<HTMLDivElement & HTMLLIElement>}
      className={cn("reveal", className)}
      style={{ "--reveal-delay": `${delay}ms` } as React.CSSProperties}
    >
      {children}
    </Tag>
  );
}

export function SectionHeading({
  title,
  description,
  align = "start",
  action,
}: {
  title: React.ReactNode;
  description?: string;
  align?: "start" | "center";
  action?: React.ReactNode;
}) {
  return (
    <Reveal
      className={cn(
        "mb-14 flex flex-col gap-6 md:flex-row md:items-end md:justify-between",
        align === "center" && "items-center text-center md:flex-col md:items-center",
      )}
    >
      <div className={cn("max-w-2xl", align === "center" && "mx-auto")}>
        <h2 className="font-display text-4xl leading-[1.3] text-ink-100 md:text-[3.25rem]">{title}</h2>
        {description && <p className="mt-5 text-base leading-relaxed text-ink-400 md:text-lg">{description}</p>}
      </div>
      {action}
    </Reveal>
  );
}

/** Product image with an elegant placeholder when no image was uploaded. */
export function ProductImage({
  src,
  alt,
  className,
  imgClassName,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  imgClassName?: string;
}) {
  // Callers may position the frame themselves (e.g. stacked slides); only default to
  // `relative` when they don't, since both classes on one element can't be merged.
  const positioned = /(^|\s)(absolute|fixed)(\s|$)/.test(className ?? "");
  return (
    <div className={cn("@container overflow-hidden bg-ink-800", !positioned && "relative", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={mediaUrl(src)}
          alt={alt}
          loading="lazy"
          className={cn("absolute inset-0 h-full w-full object-cover", imgClassName)}
        />
      ) : (
        <ProductArt name={alt} className={imgClassName} />
      )}
    </div>
  );
}

export function Price({
  value,
  compareAt,
  className,
  size = "md",
  showSecondary = true,
}: {
  value: number;
  compareAt?: number | null;
  className?: string;
  size?: "sm" | "md" | "lg";
  showSecondary?: boolean;
}) {
  const { data: settings } = useSettings();
  const secondary = showSecondary ? formatSecondary(value, settings) : null;
  const off = discountPercent(value, compareAt);
  const sizes = { sm: "text-base", md: "text-xl", lg: "text-3xl" };
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div className="inline-flex items-baseline gap-3" dir="ltr">
        {off && (
          <span className="text-sm text-ink-400 line-through">
            {formatPrice(compareAt!, settings)}
          </span>
        )}
        <span className={cn("font-latin font-semibold text-ink-100", sizes[size])}>
          {formatPrice(value, settings)}
        </span>
      </div>
      {secondary && <span className="text-xs text-ink-400">{secondary}</span>}
    </div>
  );
}

export function QuantityControl({
  value,
  onChange,
  max,
  size = "md",
}: {
  value: number;
  onChange: (value: number) => void;
  max?: number;
  size?: "sm" | "md";
}) {
  const limit = max && max > 0 ? Math.min(max, 99) : 99;
  const btn = cn(
    "flex items-center justify-center text-ink-200 transition-colors hover:text-ink-100 disabled:opacity-30",
    size === "sm" ? "size-8 text-lg" : "size-11 text-xl",
  );
  return (
    <div className="inline-flex items-center rounded-full border hairline bg-ink-850">
      <button type="button" className={btn} onClick={() => onChange(value + 1)} disabled={value >= limit} aria-label="زيادة">
        +
      </button>
      <span className={cn("min-w-8 text-center font-latin font-semibold text-ink-100", size === "sm" ? "text-base" : "text-lg")}>
        {value}
      </span>
      <button type="button" className={btn} onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="إنقاص">
        −
      </button>
    </div>
  );
}

/** Thin gold ornament divider. */
export function Ornament({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center justify-center gap-4", className)} aria-hidden="true">
      <span className="h-px w-12 bg-ink-100/15" />
      <span className="size-1 rounded-full bg-gold-400" />
      <span className="h-px w-12 bg-ink-100/15" />
    </div>
  );
}
