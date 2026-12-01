"use client";

import { Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { EmptyState, PageHeader } from "@/components/dashboard/ui";
import { Button, ConfirmDialog, Field, Input, Modal, Skeleton, Textarea } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { pad2 } from "@/lib/format";
import { useAdminCategories, useDeleteCategory, useSaveCategory } from "@/lib/queries";
import type { Category } from "@/lib/types";

interface Draft {
  id?: string;
  name: string;
  description: string;
  sortOrder: string;
}

export default function CategoriesPage() {
  const { data: categories, isLoading } = useAdminCategories();
  const save = useSaveCategory();
  const remove = useDeleteCategory();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [toDelete, setToDelete] = useState<Category | null>(null);

  const openNew = () => setDraft({ name: "", description: "", sortOrder: String(categories?.length ?? 0) });
  const openEdit = (c: Category) => setDraft({ id: c.id, name: c.name, description: c.description ?? "", sortOrder: String(c.sortOrder) });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (draft.name.trim().length < 2) {
      toast.error("اسم التصنيف قصير جداً");
      return;
    }
    try {
      await save.mutateAsync({
        id: draft.id,
        data: { name: draft.name.trim(), description: draft.description.trim() || null, sortOrder: Number(draft.sortOrder) || 0 },
      });
      toast.success(draft.id ? "تم حفظ التصنيف" : "تمت إضافة التصنيف");
      setDraft(null);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await remove.mutateAsync(toDelete.id);
      toast.success("تم حذف التصنيف");
      setToDelete(null);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <>
      <PageHeader
        title="التصنيفات"
        description="نظّم منتجاتك في مجموعات تسهّل التصفح."
        actions={
          <Button onClick={openNew}>
            <Plus className="size-4" /> تصنيف جديد
          </Button>
        }
      />

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-36 rounded-3xl" />)}
        </div>
      ) : !categories?.length ? (
        <EmptyState Icon={Tags} title="لا توجد تصنيفات" description="أضف تصنيفاً أول لتنظيم منتجاتك." action={<Button onClick={openNew}><Plus className="size-4" /> إضافة تصنيف</Button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c, i) => (
            <div key={c.id} className="group flex flex-col rounded-3xl border hairline bg-ink-900 p-6 transition-colors hover:border-gold-300/30">
              <div className="flex items-start justify-between">
                <span className="font-latin text-sm text-gold-500">{pad2(i + 1)}</span>
                <div className="flex gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                  <button onClick={() => openEdit(c)} className="flex size-9 items-center justify-center rounded-lg text-ink-400 hover:bg-ink-100/5 hover:text-gold-200" aria-label="تعديل">
                    <Pencil className="size-4" />
                  </button>
                  <button onClick={() => setToDelete(c)} className="flex size-9 items-center justify-center rounded-lg text-ink-400 hover:bg-ink-100/5 hover:text-danger" aria-label="حذف">
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
              <h3 className="mt-4 font-display text-2xl">{c.name}</h3>
              {c.description && <p className="mt-2 line-clamp-2 text-sm text-ink-400">{c.description}</p>}
              <p className="mt-auto pt-5 text-sm text-gold-300">{c.productCount ?? 0} منتج</p>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!draft} onClose={() => setDraft(null)} title={draft?.id ? "تعديل التصنيف" : "تصنيف جديد"}>
        {draft && (
          <form onSubmit={submit} className="space-y-5">
            <Field label="الاسم" required>
              <Input autoFocus value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="مثال: عناية بالشعر" />
            </Field>
            <Field label="الوصف">
              <Textarea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} rows={3} />
            </Field>
            <Field label="الترتيب" hint="الأرقام الأصغر تظهر أولاً.">
              <Input type="number" value={draft.sortOrder} onChange={(e) => setDraft({ ...draft, sortOrder: e.target.value })} dir="ltr" className="text-right" />
            </Field>
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="ghost" onClick={() => setDraft(null)}>إلغاء</Button>
              <Button type="submit" loading={save.isPending}>حفظ</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={remove.isPending}
        title="حذف التصنيف"
        message={`سيتم حذف «${toDelete?.name}». المنتجات داخله لن تُحذف بل ستصبح بدون تصنيف.`}
      />
    </>
  );
}
