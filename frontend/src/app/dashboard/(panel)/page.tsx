"use client";

import { AlertTriangle, ExternalLink, Film, Package, Plus, Sparkles, Tags } from "lucide-react";
import Link from "next/link";
import { Card, StatCard } from "@/components/dashboard/ui";
import { ProductImage } from "@/components/store/primitives";
import { Badge, ButtonLink, Skeleton } from "@/components/ui";
import { mediaUrl } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/format";
import { useMe, useSettings, useStats } from "@/lib/queries";

export default function DashboardHome() {
  const { data: stats, isLoading } = useStats();
  const { data: me } = useMe(true);
  const { data: settings } = useSettings();
  const setupMissing = settings && !settings.whatsappNumber && !settings.telegramUsername;

  return (
    <>
      <section className="relative mb-8 overflow-hidden rounded-[2rem] border hairline bg-ink-900 p-8 md:p-10">
        <div className="pointer-events-none absolute -top-24 -start-24 size-80 rounded-full bg-gold-400/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 end-10 hidden h-56 w-44 arch border border-gold-300/10 md:block" />
        <div className="pointer-events-none absolute -bottom-12 end-20 hidden h-56 w-44 arch border border-gold-300/[0.06] md:block" />
        <div className="relative flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-3 flex items-center gap-3 text-xs tracking-[0.25em] text-gold-300">
              <span className="h-px w-8 bg-gold-400/60" />
              لوحة التحكم
            </p>
            <h1 className="font-display text-3xl md:text-4xl">
              أهلاً <span className="text-gold">{me?.name ?? ""}</span>
            </h1>
            <p className="mt-2 max-w-md text-ink-400">نظرة سريعة على متجرك — أضف منتجاً أو ارفع فيديو جديداً بنقرة.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/" variant="ghost" target="_blank">
              <ExternalLink className="size-4" /> عرض المتجر
            </ButtonLink>
            <ButtonLink href="/dashboard/videos/new" variant="outline">
              <Film className="size-4" /> فيديو جديد
            </ButtonLink>
            <ButtonLink href="/dashboard/products/new">
              <Plus className="size-4" /> منتج جديد
            </ButtonLink>
          </div>
        </div>
      </section>

      {setupMissing && (
        <Link href="/dashboard/settings" className="mb-8 flex items-center gap-4 rounded-2xl border border-gold-400/30 bg-gold-400/10 p-5 transition-colors hover:bg-gold-400/15">
          <AlertTriangle className="size-6 shrink-0 text-gold-300" />
          <div>
            <p className="font-medium text-gold-100">أكمل إعداد وسائل الطلب</p>
            <p className="text-sm text-ink-300">أضف رقم واتساب أو معرّف تيليغرام حتى يتمكن الزبائن من إرسال طلباتهم.</p>
          </div>
        </Link>
      )}

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {isLoading || !stats ? (
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-40 rounded-3xl" />)
        ) : (
          <>
            <StatCard
              label="المنتجات"
              value={stats.products.total}
              hint={`${stats.products.published} منشور`}
              Icon={Package}
              progress={stats.products.total ? stats.products.published / stats.products.total : 0}
            />
            <StatCard
              label="الفيديوهات"
              value={stats.videos.total}
              hint={`${stats.videos.showcase} في العرض السينمائي`}
              Icon={Film}
              progress={stats.videos.total ? stats.videos.showcase / stats.videos.total : 0}
            />
            <StatCard
              label="منتجات مميّزة"
              value={stats.products.featured}
              hint="تظهر في الرئيسية"
              Icon={Sparkles}
              progress={stats.products.total ? stats.products.featured / stats.products.total : 0}
            />
            <StatCard label="التصنيفات" value={stats.categories.total} hint={`${stats.products.outOfStock} منتج نفدت كميته`} Icon={Tags} />
          </>
        )}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        <Card title="أحدث المنتجات" className="lg:col-span-3">
          <ul className="divide-y divide-ink-100/[0.05]">
            {stats?.latestProducts.map((p) => (
              <li key={p.id}>
                <Link href={`/dashboard/products/${p.id}`} className="flex items-center gap-4 py-3 transition-colors hover:text-gold-200">
                  <ProductImage src={p.images[0]} alt={p.name} className="size-12 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate">{p.name}</p>
                    <p className="text-xs text-ink-500">{p.category?.name ?? "بدون تصنيف"} • {formatDate(p.createdAt)}</p>
                  </div>
                  <span className="font-latin text-gold-200" dir="ltr">{formatPrice(p.price, settings)}</span>
                  {!p.isPublished && <Badge tone="muted">مسودة</Badge>}
                </Link>
              </li>
            ))}
          </ul>
          {stats && !stats.latestProducts.length && <p className="py-6 text-center text-sm text-ink-500">لا توجد منتجات بعد.</p>}
        </Card>

        <Card title="أحدث الفيديوهات" className="lg:col-span-2">
          <div className="grid grid-cols-2 gap-3">
            {stats?.latestVideos.map((v) => (
              <Link key={v.id} href={`/dashboard/videos/${v.id}`} className="group relative aspect-[3/4] overflow-hidden rounded-2xl border hairline bg-ink-850">
                <video src={`${mediaUrl(v.videoUrl)}#t=0.5`} poster={mediaUrl(v.posterUrl)} muted preload="metadata" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 to-transparent" />
                <p className="absolute inset-x-0 bottom-0 truncate p-3 text-sm">{v.title}</p>
              </Link>
            ))}
          </div>
          {stats && !stats.latestVideos.length && (
            <div className="py-6 text-center">
              <p className="mb-4 text-sm text-ink-500">لم تُرفع فيديوهات بعد.</p>
              <ButtonLink href="/dashboard/videos/new" variant="outline" size="sm">ارفع أول فيديو</ButtonLink>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
