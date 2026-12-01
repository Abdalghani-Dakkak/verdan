"use client";

import { MessageCircle, X } from "lucide-react";
import { useState } from "react";
import { TelegramIcon, WhatsAppIcon } from "@/components/brand/icons";
import { cn } from "@/lib/cn";
import { telegramChat, whatsappChat } from "@/lib/order-message";
import { useSettings } from "@/lib/queries";

/** Floating contact button that expands into WhatsApp / Telegram shortcuts. */
export function FloatingContact() {
  const { data: settings } = useSettings();
  const [open, setOpen] = useState(false);

  const channels = [
    settings?.whatsappEnabled && settings.whatsappNumber && {
      label: "واتساب",
      href: whatsappChat(settings.whatsappNumber, "مرحباً، لدي استفسار"),
      Icon: WhatsAppIcon,
    },
    settings?.telegramEnabled && settings.telegramUsername && {
      label: "تيليغرام",
      href: telegramChat(settings.telegramUsername),
      Icon: TelegramIcon,
    },
  ].filter(Boolean) as { label: string; href: string; Icon: typeof WhatsAppIcon }[];

  if (!channels.length) return null;

  return (
    <div className="fixed bottom-6 end-6 z-50 flex flex-col items-center gap-3">
      {channels.map(({ label, href, Icon }, i) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={label}
          title={label}
          className={cn(
            "flex size-12 items-center justify-center rounded-full border border-ink-100/15 bg-ink-950 text-ink-100 shadow-xl transition-all duration-500 hover:border-gold-400 hover:text-gold-300",
            open ? "translate-y-0 scale-100 opacity-100" : "pointer-events-none translate-y-4 scale-75 opacity-0",
          )}
          style={{ transitionDelay: open ? `${(channels.length - i) * 60}ms` : "0ms" }}
        >
          <Icon className="size-5" />
        </a>
      ))}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="تواصل معنا"
        aria-expanded={open}
        className="relative flex size-14 items-center justify-center rounded-full border border-gold-400/50 bg-ink-950 text-gold-300 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.6)] transition-transform duration-500 hover:scale-105"
      >
        
        {open ? <X className="size-6" /> : <MessageCircle className="size-6" />}
      </button>
    </div>
  );
}
