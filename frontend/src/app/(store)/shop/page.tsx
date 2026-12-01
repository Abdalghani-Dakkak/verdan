import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHero } from "@/components/store/PageHero";
import { ProductCardSkeleton } from "@/components/store/ProductCard";
import { ShopView } from "./ShopView";

export const metadata: Metadata = { title: "المتجر" };

export default function ShopPage() {
  return (
    <>
      <PageHero title="المتجر" description="كل منتجاتنا، مع البحث والتصنيفات." />
      <Suspense
        fallback={
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-5 py-16 md:px-8 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        }
      >
        <ShopView />
      </Suspense>
    </>
  );
}
