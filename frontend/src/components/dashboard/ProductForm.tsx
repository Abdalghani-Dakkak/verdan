"use client";

import { ArrowRight, ExternalLink, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button, ConfirmDialog, Field, Input, Select, Switch, Textarea } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { useAdminCategories, useDeleteProduct, useSaveProduct } from "@/lib/queries";
import type { Product, ProductInput } from "@/lib/types";
import { ImagesUploader } from "./MediaUpload";
import { Card, PageHeader } from "./ui";

interface FormState {
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  price: string;
  compareAtPrice: string;
  size: string;
  stock: string;
  images: string[];
  isPublished: boolean;
  isFeatured: boolean;
  sortOrder: string;
  categoryId: string;
}

function toState(p?: Product): FormState {
  return {
    name: p?.name ?? "",
    slug: p?.slug ?? "",
    shortDescription: p?.shortDescription ?? "",
    description: p?.description ?? "",
    price: p ? String(p.price) : "",
    compareAtPrice: p?.compareAtPrice != null ? String(p.compareAtPrice) : "",
    size: p?.size ?? "",
    stock: p ? String(p.stock) : "10",
    images: p?.images ?? [],
    isPublished: p?.isPublished ?? true,
    isFeatured: p?.isFeatured ?? false,
    sortOrder: p ? String(p.sortOrder) : "0",
    categoryId: p?.categoryId ?? "",
  };
}

type Errors = Partial<Record<keyof FormState, string>>;

export function ProductForm({ product }: { product?: Product }) {
  const router = useRouter();
  const isEdit = !!product;
  const [form, setForm] = useState<FormState>(() => toState(product));
  const [errors, setErrors] = useState<Errors>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { data: categories } = useAdminCategories();
  const save = useSaveProduct();
  const remove = useDeleteProduct();

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const bind = (key: keyof FormState) => ({
    value: form[key] as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => set(key, e.target.value as never),
  });

  const validate = (): Errors => {
    const e: Errors = {};
    if (form.name.trim().length < 2) e.name = "اسم المنتج مطلوب";
    const price = Number(form.price);
    if (form.price === "" || Number.isNaN(price) || price < 0) e.price = "أدخل سعراً صحيحاً";
    if (form.compareAtPrice !== "") {
      const compare = Number(form.compareAtPrice);
      if (Number.isNaN(compare) || compare < 0) e.compareAtPrice = "قيمة غير صحيحة";
      else if (compare <= price) e.compareAtPrice = "يجب أن يكون أعلى من السعر الحالي";
    }
    if (form.stock === "" || !Number.isInteger(Number(form.stock)) || Number(form.stock) < 0) e.stock = "أدخل عدداً صحيحاً";
    return e;
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) {
      toast.error("يرجى تصحيح الحقول المحددة");
      return;
    }
    const data: Partial<ProductInput> = {
      name: form.name.trim(),
      shortDescription: form.shortDescription.trim() || null,
      description: form.description.trim() || null,
      price: Number(form.price),
      compareAtPrice: form.compareAtPrice === "" ? null : Number(form.compareAtPrice),
      size: form.size.trim() || null,
      stock: Number(form.stock),
      images: form.images,
      isPublished: form.isPublished,
      isFeatured: form.isFeatured,
      sortOrder: Number(form.sortOrder) || 0,
      categoryId: form.categoryId || null,
    };
    if (isEdit && form.slug.trim() && form.slug.trim() !== product.slug) data.slug = form.slug.trim();

    try {
      const saved = await save.mutateAsync({ id: product?.id, data });
      toast.success(isEdit ? "تم حفظ التعديلات" : "تمت إضافة المنتج");
      if (isEdit) setForm(toState(saved));
      else router.push("/dashboard/products");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const doDelete = async () => {
    if (!product) return;
    try {
      await remove.mutateAsync(product.id);
      toast.success("تم حذف المنتج");
      router.push("/dashboard/products");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <PageHeader
        back={
          <Link href="/dashboard/products" className="mb-3 inline-flex items-center gap-2 text-sm text-ink-400 hover:text-gold-200">
            <ArrowRight className="size-4" /> المنتجات
          </Link>
        }
        title={isEdit ? product.name : "منتج جديد"}
        description={isEdit ? "عدّل بيانات المنتج ثم احفظ." : "أضف منتجاً جديداً إلى المتجر."}
        actions={
          <>
            {isEdit && product.isPublished && (
              <a href={`/products/${encodeURIComponent(product.slug)}`} target="_blank" className="inline-flex h-11 items-center gap-2 rounded-full border hairline px-5 text-sm text-ink-200 hover:text-gold-200">
                <ExternalLink className="size-4" /> عرض في المتجر
              </a>
            )}
            <Button type="submit" loading={save.isPending}>
              {isEdit ? "حفظ التعديلات" : "إضافة المنتج"}
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <Card title="المعلومات الأساسية">
            <div className="space-y-5">
              <Field label="اسم المنتج" required error={errors.name}>
                <Input {...bind("name")} placeholder="مثال: سدر المدينة" />
              </Field>
              <Field label="وصف مختصر" hint="سطر واحد يظهر على بطاقة المنتج وفي الفيديوهات.">
                <Input {...bind("shortDescription")} maxLength={300} placeholder="ورق سدر مطحون ناعماً لغسل الشعر والجسم" />
              </Field>
              <Field label="الوصف الكامل">
                <Textarea {...bind("description")} rows={7} placeholder="تفاصيل المنتج، المكونات، طريقة الاستخدام…" />
              </Field>
              {isEdit && (
                <Field label="رابط المنتج (slug)" hint="يُستخدم في عنوان صفحة المنتج.">
                  <Input {...bind("slug")} dir="auto" />
                </Field>
              )}
            </div>
          </Card>

          <Card title="الصور" description="ارفع حتى 8 صور، ورتّبها كما تريد.">
            <ImagesUploader value={form.images} onChange={(update) => setForm((f) => ({ ...f, images: update(f.images) }))} />
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="الحالة">
            <div className="space-y-3">
              <Switch checked={form.isPublished} onChange={(v) => set("isPublished", v)} label="منشور" description="يظهر في المتجر للزوار" />
              <Switch checked={form.isFeatured} onChange={(v) => set("isFeatured", v)} label="مميّز" description="يظهر في قسم المختارات بالرئيسية" />
            </div>
          </Card>

          <Card title="السعر والمخزون">
            <div className="space-y-5">
              <Field label="السعر" required error={errors.price}>
                <Input {...bind("price")} type="number" inputMode="decimal" min={0} step="0.01" dir="ltr" className="text-right" placeholder="0.00" />
              </Field>
              <Field label="السعر قبل الخصم" hint="اختياري — يظهر مشطوباً مع نسبة الخصم." error={errors.compareAtPrice}>
                <Input {...bind("compareAtPrice")} type="number" inputMode="decimal" min={0} step="0.01" dir="ltr" className="text-right" />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="الكمية" error={errors.stock} hint="0 = نفدت">
                  <Input {...bind("stock")} type="number" inputMode="numeric" min={0} dir="ltr" className="text-right" />
                </Field>
                <Field label="الحجم / الوزن">
                  <Input {...bind("size")} placeholder="100 مل" />
                </Field>
              </div>
            </div>
          </Card>

          <Card title="التنظيم">
            <div className="space-y-5">
              <Field label="التصنيف">
                <Select {...bind("categoryId")}>
                  <option value="">بدون تصنيف</option>
                  {categories?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="ترتيب العرض" hint="الأرقام الأصغر تظهر أولاً.">
                <Input {...bind("sortOrder")} type="number" dir="ltr" className="text-right" />
              </Field>
            </div>
          </Card>

          {isEdit && (
            <Button variant="danger" className="w-full" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="size-4" /> حذف المنتج
            </Button>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={doDelete}
        loading={remove.isPending}
        title="حذف المنتج"
        message={`سيتم حذف «${product?.name}» وصوره نهائياً، ولن تُحذف الفيديوهات المرتبطة به بل ستُفصل عنه. هل أنت متأكد؟`}
      />
    </form>
  );
}
