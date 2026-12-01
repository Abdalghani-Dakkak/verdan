"use client";

import { Eye, EyeOff, Package, Pencil, Plus, Search, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { EmptyState, PageHeader } from "@/components/dashboard/ui";
import { ProductImage } from "@/components/store/primitives";
import { Badge, ButtonLink, ConfirmDialog, Select, Skeleton } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format";
import { useDebounced } from "@/lib/hooks";
import { useAdminCategories, useAdminProducts, useDeleteProduct, useSaveProduct, useSettings } from "@/lib/queries";
import type { Product } from "@/lib/types";

export default function ProductsAdminPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"" | "published" | "draft">("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const debounced = useDebounced(search.trim());

  const { data: settings } = useSettings();
  const { data: categories } = useAdminCategories();
  const { data, isLoading, isFetching } = useAdminProducts({
    search: debounced || undefined,
    status: status || undefined,
    category: category || undefined,
    page,
    limit: 15,
  });
  const save = useSaveProduct();
  const remove = useDeleteProduct();

  const toggle = async (product: Product, key: "isPublished" | "isFeatured") => {
    try {
      await save.mutateAsync({ id: product.id, data: { [key]: !product[key] } });
      toast.success("تم التحديث");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await remove.mutateAsync(toDelete.id);
      toast.success("تم حذف المنتج");
      setToDelete(null);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const filtersActive = !!(debounced || status || category);

  return (
    <>
      <PageHeader
        title="المنتجات"
        description={data ? `${data.total} منتج` : "إدارة منتجات المتجر"}
        actions={
          <ButtonLink href="/dashboard/products/new">
            <Plus className="size-4" /> منتج جديد
          </ButtonLink>
        }
      />

      <div className="mb-6 flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 start-4 size-4 -translate-y-1/2 text-ink-500" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="ابحث بالاسم…"
            className="h-12 w-full rounded-xl border border-ink-100/[0.07] bg-ink-900 ps-11 pe-4 placeholder:text-ink-500 focus:border-gold-400/60 focus:outline-none"
          />
        </div>
        <Select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="md:w-48 bg-ink-900">
          <option value="">كل التصنيفات</option>
          {categories?.map((c) => (
            <option key={c.id} value={c.slug}>{c.name}</option>
          ))}
        </Select>
        <Select value={status} onChange={(e) => { setStatus(e.target.value as typeof status); setPage(1); }} className="md:w-40 bg-ink-900">
          <option value="">كل الحالات</option>
          <option value="published">منشور</option>
          <option value="draft">مسودة</option>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-20" />)}
        </div>
      ) : !data?.items.length ? (
        <EmptyState
          Icon={Package}
          title={filtersActive ? "لا توجد نتائج" : "لا توجد منتجات بعد"}
          description={filtersActive ? "جرّب تغيير الفلاتر." : "ابدأ بإضافة أول منتج إلى متجرك."}
          action={!filtersActive && <ButtonLink href="/dashboard/products/new"><Plus className="size-4" /> إضافة منتج</ButtonLink>}
        />
      ) : (
        <div className={cn("overflow-hidden rounded-3xl border hairline bg-ink-900 transition-opacity", isFetching && "opacity-70")}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b hairline text-start text-xs text-ink-500">
                  <th className="px-5 py-4 text-start font-medium">المنتج</th>
                  <th className="px-4 py-4 text-start font-medium">التصنيف</th>
                  <th className="px-4 py-4 text-start font-medium">السعر</th>
                  <th className="px-4 py-4 text-start font-medium">المخزون</th>
                  <th className="px-4 py-4 text-start font-medium">الحالة</th>
                  <th className="px-5 py-4" />
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100/[0.04]">
                {data.items.map((p) => (
                  <tr key={p.id} className="transition-colors hover:bg-ink-100/[0.02]">
                    <td className="px-5 py-3">
                      <Link href={`/dashboard/products/${p.id}`} className="flex items-center gap-3 hover:text-gold-200">
                        <ProductImage src={p.images[0]} alt={p.name} className="size-12 shrink-0 rounded-xl" />
                        <div className="min-w-0">
                          <p className="truncate font-medium">{p.name}</p>
                          {p.size && <p className="text-xs text-ink-500">{p.size}</p>}
                        </div>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-ink-300">{p.category?.name ?? "—"}</td>
                    <td className="px-4 py-3">
                      <span className="font-latin text-base text-gold-200" dir="ltr">{formatPrice(p.price, settings)}</span>
                    </td>
                    <td className="px-4 py-3">
                      {p.stock <= 0 ? <Badge tone="danger">نفدت</Badge> : <span className="font-latin text-base">{p.stock}</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1.5">
                        {p.isPublished ? <Badge tone="success">منشور</Badge> : <Badge tone="muted">مسودة</Badge>}
                        {p.isFeatured && <Badge>مميّز</Badge>}
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1">
                        <RowAction label={p.isFeatured ? "إلغاء التمييز" : "تمييز"} onClick={() => toggle(p, "isFeatured")} active={p.isFeatured}>
                          <Star className={cn("size-4", p.isFeatured && "fill-current")} />
                        </RowAction>
                        <RowAction label={p.isPublished ? "إخفاء" : "نشر"} onClick={() => toggle(p, "isPublished")}>
                          {p.isPublished ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                        </RowAction>
                        <Link href={`/dashboard/products/${p.id}`} className="flex size-9 items-center justify-center rounded-lg text-ink-400 transition-colors hover:bg-ink-100/5 hover:text-gold-200" title="تعديل" aria-label="تعديل">
                          <Pencil className="size-4" />
                        </Link>
                        <RowAction label="حذف" danger onClick={() => setToDelete(p)}>
                          <Trash2 className="size-4" />
                        </RowAction>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.pageCount > 1 && (
            <div className="flex items-center justify-between border-t hairline px-5 py-4 text-sm">
              <span className="text-ink-500">صفحة {data.page} من {data.pageCount}</span>
              <div className="flex gap-2">
                <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border hairline px-4 py-2 disabled:opacity-30 hover:text-gold-200">السابق</button>
                <button disabled={page >= data.pageCount} onClick={() => setPage((p) => p + 1)} className="rounded-lg border hairline px-4 py-2 disabled:opacity-30 hover:text-gold-200">التالي</button>
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={remove.isPending}
        title="حذف المنتج"
        message={`سيتم حذف «${toDelete?.name}» وصوره نهائياً. هل أنت متأكد؟`}
      />
    </>
  );
}

function RowAction({ children, label, onClick, danger, active }: { children: React.ReactNode; label: string; onClick: () => void; danger?: boolean; active?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cn(
        "flex size-9 items-center justify-center rounded-lg transition-colors hover:bg-ink-100/5",
        danger ? "text-ink-400 hover:text-danger" : active ? "text-gold-300" : "text-ink-400 hover:text-gold-200",
      )}
    >
      {children}
    </button>
  );
}
