import { LogoMark } from "@/components/brand/Logo";
import { cn } from "@/lib/cn";

/** Quiet placeholder for products that have no photo yet. */
export function ProductArt({ name, className }: { name: string; className?: string }) {
  return (
    <div
      className={cn("absolute inset-0 flex flex-col items-center justify-center gap-4 bg-ink-800", className)}
      aria-hidden="true"
    >
      <LogoMark className="h-[22cqw] max-h-16 min-h-8 opacity-50 grayscale" />
      <span className="hidden max-w-[80%] truncate text-center text-xs tracking-wide text-ink-400 @[160px]:block">{name}</span>
    </div>
  );
}
