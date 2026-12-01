"use client";

import { Menu, ShoppingBag, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/cn";
import { useLockBody, useMounted, useScrolled } from "@/lib/hooks";
import { useSettings } from "@/lib/queries";

export const NAV = [
  { href: "/", label: "الرئيسية" },
  { href: "/shop", label: "المتجر" },
  { href: "/videos", label: "الفيديوهات" },
  { href: "/#how-to-order", label: "طريقة الطلب" },
];

export function AnnouncementBar() {
  const { data } = useSettings();
  if (!data?.announcementEnabled || !data.announcement) return null;
  const items = Array.from({ length: 8 }, () => data.announcement!);
  return (
    <div className="relative z-50 overflow-hidden bg-ink-950">
      <div className="flex w-max animate-marquee py-2.5">
        {[0, 1].map((half) => (
          <div key={half} className="flex shrink-0" aria-hidden={half === 1}>
            {items.map((text, i) => (
              <span key={i} className="flex items-center gap-6 px-6 text-xs tracking-wide text-ink-300">
                {text}
                <span className="size-1 rounded-full bg-gold-400" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Header() {
  const pathname = usePathname();
  const scrolled = useScrolled(40);
  const cart = useCart();
  const { data: settings } = useSettings();
  const [menuOpen, setMenuOpen] = useState(false);
  const mounted = useMounted();
  useLockBody(menuOpen);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href) && !href.includes("#"));

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 border-b transition-colors duration-700",
          scrolled ? "border-ink-100/10 bg-ink-900/90 backdrop-blur-xl" : "border-transparent bg-ink-900",
        )}
      >
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-6 px-5 md:px-8">
          <Link href="/" aria-label="الصفحة الرئيسية" className="shrink-0">
            <Logo name={settings?.storeName} className="[&_img]:h-12 md:[&_img]:h-14 [&_span]:text-2xl md:[&_span]:text-3xl" />
          </Link>

          <nav className="hidden items-center gap-10 md:flex">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative py-2 text-[15px] transition-colors duration-300 hover:text-ink-100",
                  "after:absolute after:inset-x-0 after:-bottom-1 after:mx-auto after:size-1 after:rounded-full after:bg-gold-400 after:opacity-0 after:transition-opacity",
                  isActive(item.href) ? "text-ink-100 after:opacity-100" : "text-ink-400",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={cart.open}
              className="relative flex size-11 items-center justify-center rounded-full text-ink-100 transition-colors hover:bg-ink-100/[0.06]"
              aria-label="السلة"
            >
              <ShoppingBag className="size-[18px]" strokeWidth={1.6} />
              {mounted && cart.hydrated && cart.count > 0 && (
                <span className="absolute top-0.5 end-0.5 flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-gold px-1 font-latin text-[11px] font-bold text-ink-950">
                  {cart.count}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="flex size-11 items-center justify-center rounded-full text-ink-100 hover:bg-ink-100/[0.06] md:hidden"
              aria-label="القائمة"
            >
              <Menu className="size-5" strokeWidth={1.6} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      <div
        className={cn(
          "fixed inset-0 z-[65] bg-ink-950/98 backdrop-blur-xl transition-all duration-700 md:hidden",
          menuOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      >
        <div className="flex h-20 items-center justify-between px-5">
          <Logo name={settings?.storeName} className="[&_img]:h-12 [&_span]:text-2xl" />
          <button onClick={() => setMenuOpen(false)} className="flex size-11 items-center justify-center rounded-full border hairline" aria-label="إغلاق">
            <X className="size-5" />
          </button>
        </div>
        <nav className="flex flex-col gap-2 px-8 pt-12">
          {NAV.map((item, i) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className={cn(
                "flex items-baseline justify-between border-b hairline py-5 font-display text-3xl transition-all duration-700",
                menuOpen ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0",
                isActive(item.href) ? "text-gold-300" : "text-ink-100",
              )}
              style={{ transitionDelay: menuOpen ? `${120 + i * 70}ms` : "0ms" }}
            >
              {item.label}
              <span className="font-latin text-base text-ink-500">0{i + 1}</span>
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
