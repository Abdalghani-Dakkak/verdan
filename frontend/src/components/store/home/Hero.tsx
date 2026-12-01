"use client";

import Link from "next/link";
import { ButtonLink } from "@/components/ui";
import { mediaUrl } from "@/lib/api";
import { useSettings } from "@/lib/queries";
import type { Video } from "@/lib/types";

/** Static hero photo shipped with the site (replace /public/hero.jpg with your own). */
const HERO_IMAGE = "/hero.jpg";

/**
 * The page's one bold moment: a bowl of ground sidr on dark wood, with an oversized
 * headline whose second line runs across the edge of the photo.
 */
export function Hero({ video }: { video?: Video }) {
  const { data: settings } = useSettings();
  const tagline = settings?.tagline || "سدرٌ وحناء وأعشاب طبيعية، نقيّة بلا إضافات";

  return (
    <section className="relative isolate flex min-h-[max(620px,calc(100svh-7rem))] items-end overflow-hidden bg-ink-950">
      {/* Photo: full-bleed on phones, the far (left) 58% on wider screens */}
      <div className="hero-photo absolute inset-0 -z-10 md:inset-y-0 md:left-0 md:right-auto md:w-[58%]">
        {video ? (
          <video
            src={mediaUrl(video.videoUrl)}
            poster={mediaUrl(video.posterUrl)}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            className="h-full w-full object-cover"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={HERO_IMAGE} alt="" fetchPriority="high" className="h-full w-full object-cover object-[18%_50%]" />
        )}
        {/* melt the photo into black: from the bottom on phones, from the text side on desktop */}
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/70 to-ink-950/10 md:bg-gradient-to-l md:from-ink-950 md:via-ink-950/20 md:to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink-950 to-transparent" />
      </div>

      <div className="mx-auto w-full max-w-7xl px-5 pb-14 md:px-8 md:pb-20">
        <h1 className="font-display text-[clamp(3.25rem,9vw,8.5rem)] leading-[1.4] text-ink-100">
          <span className="hero-line block" style={{ "--d": "0.5s" } as React.CSSProperties}>
            خُضرةٌ من الأرض
          </span>
          <span className="hero-line block md:-me-[6vw]" style={{ "--d": "0.75s" } as React.CSSProperties}>
            بلمسةٍ ملكيّة
          </span>
        </h1>

        <div
          className="hero-line mt-10 flex max-w-xl flex-col gap-8 md:mt-12"
          style={{ "--d": "1.1s" } as React.CSSProperties}
        >
          <p className="text-base leading-loose text-ink-300 md:text-lg">
            {tagline}. اطلب برسالة واحدة على واتساب أو تيليغرام.
          </p>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            <ButtonLink href="/shop" size="lg">
              تصفّح المنتجات
            </ButtonLink>
            <Link
              href={video ? "#stories" : "/#how-to-order"}
              className="text-sm text-ink-300 underline decoration-ink-500 underline-offset-8 transition-colors hover:text-ink-100 hover:decoration-gold-300"
            >
              {video ? "شاهد القصة" : "كيف أطلب؟"}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
