import { brand } from "@/lib/brand";
import { cn } from "@/lib/cn";

/** The crown-and-leaves emblem (transparent PNG, gold). */
export function LogoMark({ className }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={brand.logoSrc} alt="" className={cn("h-10 w-auto", className)} />;
}

/** Emblem + store name. The name is set in Bodoni 72 Italic (see `.wordmark` in globals.css). */
export function Logo({
  className,
  name = brand.name,
  showName = true,
}: {
  className?: string;
  name?: string;
  showName?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-3", className)} dir="ltr">
      <LogoMark />
      {showName ? (
        <span className="wordmark text-2xl whitespace-nowrap text-gold-300">{name || brand.name}</span>
      ) : (
        <span className="sr-only">{name || brand.name}</span>
      )}
    </span>
  );
}
