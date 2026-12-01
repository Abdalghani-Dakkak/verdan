import { Suspense } from "react";
import { Skeleton } from "@/components/ui";
import { ProductView } from "./ProductView";

export default function ProductPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-2 md:px-8">
          <Skeleton className="aspect-[4/5] rounded-none" />
          <div className="space-y-5">
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-12 w-2/3" />
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      }
    >
      <ProductView />
    </Suspense>
  );
}
