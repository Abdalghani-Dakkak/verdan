"use client";

import { ArrowRight, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button, ConfirmDialog, Field, Input, Select, Switch, Textarea } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { useAdminProducts, useDeleteVideo, useSaveVideo } from "@/lib/queries";
import type { Video, VideoInput } from "@/lib/types";
import { SingleFileUploader } from "./MediaUpload";
import { Card, PageHeader } from "./ui";

interface FormState {
  title: string;
  description: string;
  videoUrl: string | null;
  posterUrl: string | null;
  productId: string;
  isShowcase: boolean;
  isPublished: boolean;
  sortOrder: string;
}

const toState = (v?: Video, productId?: string): FormState => ({
  title: v?.title ?? "",
  description: v?.description ?? "",
  videoUrl: v?.videoUrl ?? null,
  posterUrl: v?.posterUrl ?? null,
  productId: v?.productId ?? productId ?? "",
  isShowcase: v?.isShowcase ?? false,
  isPublished: v?.isPublished ?? true,
  sortOrder: v ? String(v.sortOrder) : "0",
});

export function VideoForm({ video, defaultProductId }: { video?: Video; defaultProductId?: string }) {
  const router = useRouter();
  const isEdit = !!video;
  const [form, setForm] = useState<FormState>(() => toState(video, defaultProductId));
  const [uploading, setUploading] = useState(false);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const products = useAdminProducts({ limit: 100, sort: "name" });
  const save = useSaveVideo();
  const remove = useDeleteVideo();

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.title.trim().length < 2) {
      setTitleError("عنوان الفيديو مطلوب");
      toast.error("عنوان الفيديو مطلوب");
      return;
    }
    if (!form.videoUrl) {
      toast.error("يرجى رفع ملف الفيديو أولاً");
      return;
    }
    const data: VideoInput = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      videoUrl: form.videoUrl,
      posterUrl: form.posterUrl,
      productId: form.productId || null,
      isShowcase: form.isShowcase,
      isPublished: form.isPublished,
      sortOrder: Number(form.sortOrder) || 0,
    };
    try {
      const saved = await save.mutateAsync({ id: video?.id, data });
      toast.success(isEdit ? "تم حفظ التعديلات" : "تمت إضافة الفيديو");
      if (isEdit) setForm(toState(saved));
      else router.push("/dashboard/videos");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const doDelete = async () => {
    if (!video) return;
    try {
      await remove.mutateAsync(video.id);
      toast.success("تم حذف الفيديو");
      router.push("/dashboard/videos");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <PageHeader
        back={
          <Link href="/dashboard/videos" className="mb-3 inline-flex items-center gap-2 text-sm text-ink-400 hover:text-gold-200">
            <ArrowRight className="size-4" /> الفيديوهات
          </Link>
        }
        title={isEdit ? video.title : "فيديو جديد"}
        description="الفيديوهات تظهر في الصفحة الرئيسية، معرض الفيديو، وصفحة المنتج المرتبط."
        actions={
          <Button type="submit" loading={save.isPending} disabled={uploading}>
            {uploading ? "جارٍ الرفع…" : isEdit ? "حفظ التعديلات" : "إضافة الفيديو"}
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <Card title="ملف الفيديو" description="يفضّل فيديو عمودي (9:16) أو أفقي بجودة عالية وحجم معقول.">
            <SingleFileUploader kind="video" value={form.videoUrl} onChange={(url) => set("videoUrl", url)} onUploadingChange={setUploading} />
          </Card>

          <Card title="التفاصيل">
            <div className="space-y-5">
              <Field label="العنوان" required error={titleError}>
                <Input
                  value={form.title}
                  onChange={(e) => {
                    set("title", e.target.value);
                    setTitleError(null);
                  }}
                  placeholder="مثال: كيف نطحن السدر ونعبّئه"
                />
              </Field>
              <Field label="الوصف" hint="يظهر فوق الفيديو في القسم السينمائي وفي نافذة العرض.">
                <Textarea value={form.description} onChange={(e) => set("description", e.target.value)} rows={4} />
              </Field>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="الظهور">
            <div className="space-y-3">
              <Switch checked={form.isPublished} onChange={(v) => set("isPublished", v)} label="منشور" description="يظهر للزوار في المتجر" />
              <Switch
                checked={form.isShowcase}
                onChange={(v) => set("isShowcase", v)}
                label="عرض سينمائي"
                description="قسم كامل الشاشة في الصفحة الرئيسية"
              />
            </div>
          </Card>

          <Card title="المنتج المرتبط" description="يظهر زر الشراء مع الفيديو.">
            <Select value={form.productId} onChange={(e) => set("productId", e.target.value)}>
              <option value="">بدون منتج</option>
              {products.data?.items.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {!p.isPublished ? " (مسودة)" : ""}
                </option>
              ))}
            </Select>
          </Card>

          <Card title="صورة الغلاف" description="اختيارية — تظهر قبل تشغيل الفيديو.">
            <SingleFileUploader kind="image" value={form.posterUrl} onChange={(url) => set("posterUrl", url)} onUploadingChange={setUploading} />
          </Card>

          <Card title="الترتيب">
            <Field hint="الأرقام الأصغر تظهر أولاً.">
              <Input type="number" value={form.sortOrder} onChange={(e) => set("sortOrder", e.target.value)} dir="ltr" className="text-right" />
            </Field>
          </Card>

          {isEdit && (
            <Button variant="danger" className="w-full" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="size-4" /> حذف الفيديو
            </Button>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={doDelete}
        loading={remove.isPending}
        title="حذف الفيديو"
        message={`سيتم حذف «${video?.title}» وملفه نهائياً. هل أنت متأكد؟`}
      />
    </form>
  );
}
