"use client";

import { Clapperboard, Eye, EyeOff, Film, Pencil, Play, Plus, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { EmptyState, PageHeader } from "@/components/dashboard/ui";
import { VideoModal } from "@/components/store/VideoModal";
import { Badge, ButtonLink, ConfirmDialog, Select, Skeleton } from "@/components/ui";
import { errorMessage, mediaUrl } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useDebounced } from "@/lib/hooks";
import { useAdminVideos, useDeleteVideo, useSaveVideo } from "@/lib/queries";
import type { Video } from "@/lib/types";

export default function VideosAdminPage() {
  const [search, setSearch] = useState("");
  const [published, setPublished] = useState<"" | "true" | "false">("");
  const [preview, setPreview] = useState<Video | null>(null);
  const [toDelete, setToDelete] = useState<Video | null>(null);
  const debounced = useDebounced(search.trim());

  const { data, isLoading, isFetching } = useAdminVideos({
    search: debounced || undefined,
    published: published === "" ? undefined : published === "true",
    limit: 100,
  });
  const save = useSaveVideo();
  const remove = useDeleteVideo();

  const toggle = async (video: Video, key: "isPublished" | "isShowcase") => {
    try {
      await save.mutateAsync({ id: video.id, data: { [key]: !video[key] } });
      toast.success("تم التحديث");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await remove.mutateAsync(toDelete.id);
      toast.success("تم حذف الفيديو");
      setToDelete(null);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const filtersActive = !!(debounced || published);

  return (
    <>
      <PageHeader
        title="الفيديوهات"
        description="فيديوهات عرض المنتجات في المتجر."
        actions={
          <ButtonLink href="/dashboard/videos/new">
            <Plus className="size-4" /> فيديو جديد
          </ButtonLink>
        }
      />

      <div className="mb-6 flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 start-4 size-4 -translate-y-1/2 text-ink-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث بالعنوان…"
            className="h-12 w-full rounded-xl border border-ink-100/[0.07] bg-ink-900 ps-11 pe-4 placeholder:text-ink-500 focus:border-gold-400/60 focus:outline-none"
          />
        </div>
        <Select value={published} onChange={(e) => setPublished(e.target.value as typeof published)} className="md:w-44 bg-ink-900">
          <option value="">كل الحالات</option>
          <option value="true">منشور</option>
          <option value="false">مخفي</option>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="aspect-[4/5] rounded-3xl" />)}
        </div>
      ) : !data?.items.length ? (
        <EmptyState
          Icon={Film}
          title={filtersActive ? "لا توجد نتائج" : "لا توجد فيديوهات بعد"}
          description={filtersActive ? "جرّب تغيير الفلاتر." : "ارفع فيديوهات لمنتجاتك لتظهر في الصفحة الرئيسية وصفحات المنتجات."}
          action={!filtersActive && <ButtonLink href="/dashboard/videos/new"><Plus className="size-4" /> رفع فيديو</ButtonLink>}
        />
      ) : (
        <div className={cn("grid gap-5 sm:grid-cols-2 lg:grid-cols-3", isFetching && "opacity-70")}>
          {data.items.map((v) => (
            <article key={v.id} className="group overflow-hidden rounded-3xl border hairline bg-ink-900 transition-colors hover:border-gold-300/30">
              <button type="button" onClick={() => setPreview(v)} className="relative block aspect-video w-full overflow-hidden bg-black" aria-label="معاينة">
                <video src={`${mediaUrl(v.videoUrl)}#t=0.5`} poster={mediaUrl(v.posterUrl)} muted preload="metadata" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                <span className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition-opacity group-hover:opacity-100">
                  <span className="flex size-14 items-center justify-center rounded-full bg-gold text-ink-950">
                    <Play className="size-5 fill-current" />
                  </span>
                </span>
                <div className="absolute top-3 start-3 flex gap-1.5">
                  {v.isPublished ? <Badge tone="success" className="bg-ink-950/80">منشور</Badge> : <Badge tone="muted" className="bg-ink-950/80">مخفي</Badge>}
                  {v.isShowcase && <Badge className="bg-ink-950/80"><Clapperboard className="size-3" /> سينمائي</Badge>}
                </div>
              </button>
              <div className="p-5">
                <h3 className="truncate font-display text-lg">{v.title}</h3>
                <p className="mt-1 truncate text-sm text-ink-500">
                  {v.product ? <>مرتبط بـ <span className="text-gold-300">{v.product.name}</span></> : "غير مرتبط بمنتج"}
                </p>
                <div className="mt-4 flex items-center justify-between border-t hairline pt-4">
                  <div className="flex gap-1">
                    <Action label={v.isShowcase ? "إزالة من العرض السينمائي" : "إضافة للعرض السينمائي"} active={v.isShowcase} onClick={() => toggle(v, "isShowcase")}>
                      <Clapperboard className="size-4" />
                    </Action>
                    <Action label={v.isPublished ? "إخفاء" : "نشر"} onClick={() => toggle(v, "isPublished")}>
                      {v.isPublished ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </Action>
                  </div>
                  <div className="flex gap-1">
                    <Link href={`/dashboard/videos/${v.id}`} className="flex size-9 items-center justify-center rounded-lg text-ink-400 hover:bg-ink-100/5 hover:text-gold-200" aria-label="تعديل" title="تعديل">
                      <Pencil className="size-4" />
                    </Link>
                    <Action label="حذف" danger onClick={() => setToDelete(v)}>
                      <Trash2 className="size-4" />
                    </Action>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <VideoModal video={preview} onClose={() => setPreview(null)} />
      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={remove.isPending}
        title="حذف الفيديو"
        message={`سيتم حذف «${toDelete?.title}» وملفه نهائياً. هل أنت متأكد؟`}
      />
    </>
  );
}

function Action({ children, label, onClick, danger, active }: { children: React.ReactNode; label: string; onClick: () => void; danger?: boolean; active?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "flex size-9 items-center justify-center rounded-lg transition-colors hover:bg-ink-100/5",
        danger ? "text-ink-400 hover:text-danger" : active ? "text-gold-300" : "text-ink-400 hover:text-gold-200",
      )}
    >
      {children}
    </button>
  );
}
