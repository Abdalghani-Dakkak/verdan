"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { FacebookIcon, InstagramIcon, TelegramIcon, TikTokIcon, WhatsAppIcon } from "@/components/brand/icons";
import { brand } from "@/lib/brand";
import { telegramChat, whatsappChat } from "@/lib/order-message";
import { useCategories, useSettings } from "@/lib/queries";
import { NAV } from "./Header";

export function Footer() {
  const { data: settings } = useSettings();
  const { data: categories } = useCategories();
  const [year, setYear] = useState<number | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- current year must be read on the client
  useEffect(() => setYear(new Date().getFullYear()), []);

  const socials = [
    settings?.whatsappNumber && settings.whatsappEnabled && { href: whatsappChat(settings.whatsappNumber), label: "واتساب", Icon: WhatsAppIcon },
    settings?.telegramUsername && settings.telegramEnabled && { href: telegramChat(settings.telegramUsername), label: "تيليغرام", Icon: TelegramIcon },
    settings?.instagramUrl && { href: settings.instagramUrl, label: "إنستغرام", Icon: InstagramIcon },
    settings?.facebookUrl && { href: settings.facebookUrl, label: "فيسبوك", Icon: FacebookIcon },
    settings?.tiktokUrl && { href: settings.tiktokUrl, label: "تيك توك", Icon: TikTokIcon },
  ].filter(Boolean) as { href: string; label: string; Icon: typeof WhatsAppIcon }[];

  return (
    <footer className="relative mt-auto overflow-hidden bg-ink-900">
      <div className="relative mx-auto max-w-7xl px-5 pt-20 pb-10 md:px-8">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <Logo name={settings?.storeName} className="[&_img]:h-16 [&_span]:text-3xl" />
            <p className="mt-6 max-w-sm leading-relaxed text-ink-400">{settings?.tagline || brand.description}</p>
            {socials.length > 0 && (
              <div className="mt-8 flex gap-3">
                {socials.map(({ href, label, Icon }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="flex size-11 items-center justify-center rounded-full border hairline text-ink-300 transition-all duration-500 hover:border-ink-100/40 hover:text-ink-100"
                  >
                    <Icon className="size-[18px]" />
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="md:col-span-3">
            <h4 className="mb-6 eyebrow">روابط</h4>
            <ul className="space-y-3">
              {NAV.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-ink-300 transition-colors hover:text-ink-100">
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/checkout" className="text-ink-300 transition-colors hover:text-ink-100">
                  السلة
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h4 className="mb-6 eyebrow">التصنيفات</h4>
            <ul className="grid grid-cols-2 gap-3">
              {categories?.map((c) => (
                <li key={c.id}>
                  <Link href={`/shop?category=${encodeURIComponent(c.slug)}`} className="text-ink-300 transition-colors hover:text-ink-100">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="my-14 h-px bg-ink-100/10" />

        <div className="flex flex-col items-center justify-between gap-4 text-sm text-ink-500 md:flex-row">
          <p>
            © {year ?? ""} <span className="font-latin tracking-widest">{settings?.storeName ?? brand.name}</span> — جميع الحقوق محفوظة
          </p>
          <p>الطلب عبر واتساب وتيليغرام • توصيل لجميع المحافظات</p>
        </div>
      </div>
    </footer>
  );
}
