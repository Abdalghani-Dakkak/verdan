"use client";

import { useParams } from "next/navigation";
import { ProductForm } from "@/components/dashboard/ProductForm";
import { ButtonLink, Spinner } from "@/components/ui";
import { useAdminProduct } from "@/lib/queries";

export function EditProduct() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, isError } = useAdminProduct(id);

  if (isLoading) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (isError || !data) {
    return (
      <div className="flex flex-col items-center gap-4 py-24 text-center">
        <p className="font-display text-2xl">المنتج غير موجود</p>
        <ButtonLink href="/dashboard/products" variant="outline">العودة إلى المنتجات</ButtonLink>
      </div>
    );
  }
  return <ProductForm key={data.id} product={data} />;
}
