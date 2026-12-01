"use client";

import { Play } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { TelegramIcon, WhatsAppIcon } from "@/components/brand/icons";
import { ButtonLink } from "@/components/ui";
import { mediaUrl } from "@/lib/api";
import { telegramChat, whatsappChat } from "@/lib/order-message";
import { useCategories, useProducts, useSettings } from "@/lib/queries";
import type { Video } from "@/lib/types";
import { ProductCard, ProductCardSkeleton } from "../ProductCard";
import { Reveal, SectionHeading } from "../primitives";
import { VideoModal } from "../VideoModal";

/* ───────────── Featured products ───────────── */
export function FeaturedProducts() {
  const featured = useProducts({ featured: true, limit: 8, sort: "featured" });
  const latest = useProducts({ limit: 8 }, featured.isSuccess && featured.data.items.length === 0);
  const items = featured.data?.items.length ? featured.data.items : latest.data?.items;
  const loading = featured.isLoading || (featured.data?.items.length === 0 && latest.isLoading);

  return (
    <section id="featured" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-24 md:px-8 md:py-32">
      <SectionHeading
        title="منتجات مختارة"
        description="سدر ونواة تمر وحناء وأعشاب طبيعية، كما تخرج من الأرض."
        action={
          <Link href="/shop" className="text-sm text-ink-300 underline decoration-ink-500 underline-offset-8 transition-colors hover:text-ink-100 hover:decoration-gold-300">
            كل المنتجات
          </Link>
        }
      />
      <div className="grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-6 lg:grid-cols-4">
        {loading
          ? Array.from({ length: 4 }, (_, i) => <ProductCardSkeleton key={i} />)
          : items?.map((product, i) => (
              <Reveal key={product.id} delay={(i % 4) * 80}>
                <ProductCard product={product} />
              </Reveal>
            ))}
      </div>
      {featured.isError || latest.isError ? (
        <p className="py-16 text-center text-ink-400">تعذّر تحميل المنتجات. تحقّق من اتصالك ثم أعد تحميل الصفحة.</p>
      ) : (
        !loading && !items?.length && <p className="py-16 text-center text-ink-400">لا توجد منتجات معروضة حالياً.</p>
      )}
    </section>
  );
}

/* ───────────── Brand story (dark band) ───────────── */
export function BrandStory() {
  const { data: settings } = useSettings();
  return (
    <section className="surface-dark">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-24 md:grid-cols-2 md:gap-20 md:px-8 md:py-32">
        <Reveal className="relative aspect-[4/3] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/story.jpg" alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        </Reveal>
        <Reveal delay={120}>
          <h2 className="font-display text-4xl leading-[1.3] text-ink-100 md:text-5xl">
            من الأرض، بلا إضافات
          </h2>
          <p className="mt-6 max-w-lg leading-loose text-ink-300">
            في {settings?.storeName || "Verdan"} نختار كل منتج بأنفسنا: سدرٌ من المدينة، نوى تمرٍ محمّص، وحناءٌ مطحونة ثلاث مرات.
            لا مواد حافظة ولا عطور مضافة: نجفّف ونطحن ونعبّئ، ثم نؤكد طلبك معك برسالة.
          </p>
          <div className="mt-10">
            <ButtonLink href="/shop" variant="outline">
              تصفّح المنتجات
            </ButtonLink>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ───────────── Categories (editorial index) ───────────── */
export function CategoriesStrip() {
  const { data: categories } = useCategories();
  if (!categories?.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-32">
      <SectionHeading title="تسوّق حسب التصنيف" />
      <ul className="border-t hairline">
        {categories.map((category) => (
          <li key={category.id} className="border-b hairline">
            <Link
              href={`/shop?category=${encodeURIComponent(category.slug)}`}
              className="group flex items-baseline justify-between gap-6 py-7 md:py-9"
            >
              <span className="font-display text-3xl text-ink-100 transition-colors group-hover:text-gold-300 md:text-5xl">
                {category.name}
              </span>
              <span className="text-sm text-ink-400">{category.productCount ?? 0} منتج</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ───────────── Video reels (dark band) ───────────── */
export function VideoReels({ videos, title = "لحظات من عالمنا" }: { videos: Video[]; title?: string }) {
  const [active, setActive] = useState<Video | null>(null);
  if (!videos.length) return null;
  return (
    <section className="surface-dark py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <SectionHeading
          title={title}
          description="شاهد منتجاتنا عن قرب قبل أن تطلبها."
          action={
            <Link href="/videos" className="text-sm text-ink-300 underline decoration-ink-500 underline-offset-8 transition-colors hover:text-ink-100 hover:decoration-gold-300">
              كل الفيديوهات
            </Link>
          }
        />
      </div>
      <div className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 md:px-[max(2rem,calc((100vw-80rem)/2+2rem))]">
        {videos.map((video, i) => (
          <Reveal key={video.id} delay={Math.min(i, 5) * 80} className="snap-start">
            <ReelCard video={video} onOpen={() => setActive(video)} />
          </Reveal>
        ))}
      </div>
      <VideoModal video={active} onClose={() => setActive(null)} />
    </section>
  );
}

export function ReelCard({ video, onOpen, className = "w-60 md:w-72" }: { video: Video; onOpen: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      onMouseEnter={(e) => e.currentTarget.querySelector("video")?.play().catch(() => {})}
      onMouseLeave={(e) => e.currentTarget.querySelector("video")?.pause()}
      className={`group relative block aspect-[9/16] shrink-0 overflow-hidden bg-ink-850 text-start ${className}`}
    >
      <video
        src={`${mediaUrl(video.videoUrl)}#t=0.5`}
        poster={mediaUrl(video.posterUrl)}
        muted
        loop
        playsInline
        preload="metadata"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.2s] ease-[var(--ease-luxe)] group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent" />
      <span className="absolute top-4 end-4 flex size-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition-colors duration-500 group-hover:bg-gold-300 group-hover:text-ink-950">
        <Play className="size-4 fill-current" />
      </span>
      <div className="absolute inset-x-0 bottom-0 p-5 text-white">
        <p className="font-display text-lg leading-snug">{video.title}</p>
        {video.product && <p className="mt-1 text-xs text-white/70">{video.product.name}</p>}
      </div>
    </button>
  );
}

/* ───────────── How to order ───────────── */
/** Arabic-Indic step numerals: the steps are a real sequence, so they earn numbering. */
const STEP_NUMERALS = ["١", "٢", "٣", "٤"];

const STEPS = [
  { title: "اختر منتجاتك", text: "تصفّح المتجر وأضف ما يعجبك إلى السلة." },
  { title: "راجع سلتك", text: "تأكد من المنتجات والكميات قبل المتابعة." },
  { title: "بيانات التوصيل", text: "أدخل اسمك ورقمك وعنوان التوصيل." },
  { title: "أرسل الطلب", text: "يصلنا طلبك جاهزاً عبر واتساب أو تيليغرام، ونؤكده معك." },
];

export function HowToOrder() {
  return (
    <section id="how-to-order" className="scroll-mt-24 border-t hairline bg-ink-950">
      <div className="mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-32">
        <SectionHeading title="كيف تطلب" description="لا حاجة لحساب أو دفع إلكتروني: يصلنا طلبك كرسالة ونؤكده معك." />
        <ol className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {STEPS.map(({ title, text }, i) => (
            <Reveal as="li" key={title} delay={i * 100} className="border-t border-ink-100/20 pt-6">
              <span className="font-display text-5xl leading-none text-gold-300">{STEP_NUMERALS[i]}</span>
              <h3 className="mt-4 font-display text-2xl text-ink-100">{title}</h3>
              <p className="mt-3 max-w-64 text-sm leading-relaxed text-ink-400">{text}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ───────────── Contact (dark band) ───────────── */
export function ContactBand() {
  const { data: settings } = useSettings();
  const wa = settings?.whatsappEnabled && settings.whatsappNumber;
  const tg = settings?.telegramEnabled && settings.telegramUsername;
  if (!wa && !tg) return null;
  return (
    <section className="surface-dark">
      <Reveal className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-10 px-5 py-20 md:flex-row md:items-center md:px-8 md:py-24">
        <div>
          <h2 className="font-display text-4xl text-ink-100 md:text-5xl">هل لديك سؤال؟</h2>
          <p className="mt-4 max-w-lg text-ink-400">فريقنا جاهز لمساعدتك في اختيار ما يناسبك — راسلنا مباشرة.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {wa && (
            <a
              href={whatsappChat(settings!.whatsappNumber!, "مرحباً، لدي استفسار")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-14 items-center gap-3 rounded-full bg-gold-300 px-8 font-medium text-ink-950 transition-colors hover:bg-gold-200"
            >
              <WhatsAppIcon className="size-5" />
              واتساب
            </a>
          )}
          {tg && (
            <a
              href={telegramChat(settings!.telegramUsername!)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-14 items-center gap-3 rounded-full border border-ink-100/25 px-8 text-ink-100 transition-colors hover:border-ink-100"
            >
              <TelegramIcon className="size-5" />
              تيليغرام
            </a>
          )}
        </div>
      </Reveal>
    </section>
  );
}
