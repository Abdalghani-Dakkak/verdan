"use client";

import { ShoppingBag, Trash2, X } from "lucide-react";
import Link from "next/link";
import { ButtonLink } from "@/components/ui";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/cn";
import { formatPrice, formatSecondary } from "@/lib/format";
import { useEscape, useLockBody, useMounted } from "@/lib/hooks";
import { useSettings } from "@/lib/queries";
import { ProductImage, QuantityControl } from "./primitives";

export function CartDrawer() {
  const cart = useCart();
  const { data: settings } = useSettings();
  useLockBody(cart.isOpen);
  useEscape(cart.isOpen, cart.close);
  const secondary = formatSecondary(cart.subtotal, settings);
  const mounted = useMounted();
  if (!mounted) return null;

  return (
    <div className={cn("fixed inset-0 z-[70]", !cart.isOpen && "pointer-events-none")} aria-hidden={!cart.isOpen}>
      <button
        aria-label="إغلاق السلة"
        onClick={cart.close}
        className={cn(
          "absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-500",
          cart.isOpen ? "opacity-100" : "opacity-0",
        )}
        tabIndex={cart.isOpen ? 0 : -1}
      />
      <aside
        className={cn(
          "absolute inset-y-0 start-0 flex w-full max-w-md flex-col border-e hairline bg-ink-900 shadow-2xl transition-transform duration-700 ease-[var(--ease-luxe)]",
          cart.isOpen ? "translate-x-0" : "translate-x-full",
        )}
        role="dialog"
        aria-label="سلة التسوق"
      >
        <div className="flex items-center justify-between border-b hairline px-6 py-5">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-2xl">سلة التسوق</h2>
            {cart.count > 0 && <span className="font-latin text-ink-400">({cart.count})</span>}
          </div>
          <button onClick={cart.close} className="flex size-10 items-center justify-center rounded-full border hairline text-ink-300 hover:text-ink-100" aria-label="إغلاق">
            <X className="size-5" />
          </button>
        </div>

        {cart.items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 px-8 text-center">
            <div className="flex size-24 items-center justify-center rounded-full bg-ink-800">
              <ShoppingBag className="size-8 text-ink-400" strokeWidth={1.3} />
            </div>
            <p className="font-display text-xl">سلتك فارغة</p>
            <p className="text-sm text-ink-400">اكتشف منتجاتنا وأضف ما يناسب ذوقك.</p>
            <ButtonLink href="/shop" onClick={cart.close} variant="outline">
              تصفّح المتجر
            </ButtonLink>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-ink-100/[0.05] overflow-y-auto px-6">
              {cart.items.map((item) => (
                <li key={item.productId} className="flex gap-4 py-5">
                  <Link href={`/products/${encodeURIComponent(item.slug)}`} onClick={cart.close} className="shrink-0">
                    <ProductImage src={item.image} alt={item.name} className="h-24 w-20 shrink-0" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-display text-lg">{item.name}</p>
                        {item.size && <p className="text-xs text-ink-400">{item.size}</p>}
                      </div>
                      <button onClick={() => cart.remove(item.productId)} className="text-ink-500 transition-colors hover:text-danger" aria-label="حذف">
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <QuantityControl size="sm" value={item.quantity} max={item.stock} onChange={(q) => cart.setQuantity(item.productId, q)} />
                      <span className="font-latin font-semibold text-ink-100" dir="ltr">
                        {formatPrice(item.price * item.quantity, settings)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t hairline bg-ink-950/60 px-6 py-6">
              <div className="mb-1 flex items-baseline justify-between">
                <span className="text-ink-300">المجموع</span>
                <span className="font-latin text-2xl font-semibold text-ink-100" dir="ltr">
                  {formatPrice(cart.subtotal, settings)}
                </span>
              </div>
              {secondary && <p className="mb-4 text-left text-xs text-ink-400">≈ {secondary}</p>}
              <p className="mb-5 text-xs text-ink-400">يتم تأكيد الطلب ورسوم التوصيل عبر واتساب أو تيليغرام.</p>
              <ButtonLink href="/checkout" onClick={cart.close} size="lg" className="w-full">
                إتمام الطلب
              </ButtonLink>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
