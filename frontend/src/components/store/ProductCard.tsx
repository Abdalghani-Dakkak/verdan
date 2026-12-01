"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/cn";
import { discountPercent } from "@/lib/format";
import type { Product } from "@/lib/types";
import { Price, ProductImage } from "./primitives";

export function ProductCard({ product, className }: { product: Product; className?: string }) {
  const cart = useCart();
  const soldOut = product.stock <= 0;
  const off = discountPercent(product.price, product.compareAtPrice);
  const href = `/products/${encodeURIComponent(product.slug)}`;

  const add = () => {
    cart.add(product);
    toast.success(`أُضيف «${product.name}» إلى السلة`, {
      action: { label: "عرض السلة", onClick: cart.open },
    });
  };

  return (
    <article className={cn("group relative flex flex-col", className)}>
      <div className="relative overflow-hidden bg-ink-800">
        <Link href={href} className="block" aria-label={product.name}>
          <ProductImage
            src={product.images[0]}
            alt={product.name}
            className="aspect-[4/5]"
          />
          {product.images[1] && (
            <ProductImage
              src={product.images[1]}
              alt=""
              className="absolute inset-0 opacity-0 transition-opacity duration-700 group-hover:opacity-100"
            />
          )}
        </Link>

        <div className="pointer-events-none absolute top-3 start-3 flex flex-col items-start gap-1.5">
          {off && (
            <span className="bg-ink-900 px-2 py-1 font-latin text-xs font-semibold text-ink-100" dir="ltr">
              -{off}%
            </span>
          )}
          {soldOut && <span className="bg-ink-900/90 px-2 py-1 text-xs text-ink-300">نفدت الكمية</span>}
        </div>

        {!soldOut && (
          <>
            {/* Desktop: full-width bar slides up on hover */}
            <button
              type="button"
              onClick={add}
              className="absolute inset-x-0 bottom-0 hidden h-12 translate-y-full items-center justify-center gap-2 border-t hairline bg-ink-950/90 text-sm text-ink-100 backdrop-blur hover:text-gold-200 transition-transform duration-500 ease-[var(--ease-luxe)] group-hover:translate-y-0 focus-visible:translate-y-0 md:flex"
            >
              <Plus className="size-4" />
              أضف إلى السلة
            </button>
            {/* Mobile: compact button */}
            <button
              type="button"
              onClick={add}
              aria-label={`أضف ${product.name} إلى السلة`}
              className="absolute bottom-3 end-3 flex size-10 items-center justify-center rounded-full bg-ink-950/85 text-gold-200 shadow-lg backdrop-blur active:scale-95 md:hidden"
            >
              <Plus className="size-4" />
            </button>
          </>
        )}
      </div>

      <div className="mt-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          {product.category && <p className="mb-1 text-xs text-ink-400">{product.category.name}</p>}
          <Link href={href}>
            <h3 className="font-display text-lg leading-snug text-ink-100 underline-offset-4 decoration-gold-400 group-hover:underline md:text-xl">
              {product.name}
            </h3>
          </Link>
          {product.size && <p className="mt-0.5 text-xs text-ink-400">{product.size}</p>}
        </div>
        <Price
          value={product.price}
          compareAt={product.compareAtPrice}
          size="sm"
          showSecondary={false}
          className="shrink-0 items-end text-left"
        />
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col">
      <div className="aspect-[4/5] bg-ink-800 shimmer" />
      <div className="mt-4 h-4 w-1/3 bg-ink-800" />
      <div className="mt-2 h-5 w-2/3 bg-ink-800" />
    </div>
  );
}
