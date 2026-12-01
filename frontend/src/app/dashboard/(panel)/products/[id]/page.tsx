import { Suspense } from "react";
import { Spinner } from "@/components/ui";
import { EditProduct } from "./EditProduct";

export default function EditProductPage() {
  return (
    <Suspense fallback={<div className="flex justify-center py-24"><Spinner /></div>}>
      <EditProduct />
    </Suspense>
  );
}
