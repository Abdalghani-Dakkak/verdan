"use client";

import { ChevronDown, Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ProductCard, ProductCardSkeleton } from "@/components/store/ProductCard";
import { Reveal } from "@/components/store/primitives";
import { Button } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useDebounced } from "@/lib/hooks";
import { useCategories, useProducts } from "@/lib/queries";
import type { ProductSort } from "@/lib/types";

const SORTS: { value: ProductSort; label: string }[] = [
  { value: "newest", label: "الأحدث" },
  { value: "featured", label: "المميزة أولاً" },
  { value: "price-asc", label: "السعر: من الأقل" },
  { value: "price-desc", label: "السعر: من الأعلى" },
  { value: "name", label: "الاسم" },
];

const PAGE_SIZE = 12;

export function ShopView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const category = params.get("category") ?? "";
  const sort = (params.get("sort") as ProductSort) || "newest";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const [search, setSearch] = useState(params.get("q") ?? "");
  const debouncedSearch = useDebounced(search.trim());

  const setParams = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (!("page" in patch)) next.delete("page");
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
  };

  // Sync debounced search into the URL.
  useEffect(() => {
    if ((params.get("q") ?? "") !== debouncedSearch) setParams({ q: debouncedSearch || null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const { data: categories } = useCategories();
  const { data, isLoading, isFetching } = useProducts({
    category: category || undefined,
    sort,
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch || undefined,
  });

  return (
    <div className="mx-auto max-w-7xl px-5 py-12 md:px-8">
      {/* Filters */}
      <div className="sticky top-20 z-30 -mx-5 mb-12 flex flex-col gap-4 border-b hairline bg-ink-900/90 px-5 py-4 backdrop-blur-xl md:static md:mx-0 md:flex-row md:items-center md:justify-between md:border-0 md:bg-transparent md:px-0 md:py-0 md:backdrop-blur-none">
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
          {[{ slug: "", name: "الكل" }, ...(categories ?? [])].map((c) => (
            <button
              key={c.slug || "all"}
              onClick={() => setParams({ category: c.slug || null })}
              className={cn(
                "h-10 shrink-0 rounded-full border px-5 text-sm transition-all duration-500",
                category === c.slug
                  ? "border-gold-300 text-gold-200"
                  : "border-ink-100/15 text-ink-300 hover:border-ink-100/50 hover:text-ink-100",
              )}
            >
              {c.name}
            </button>
          ))}
        </div>
        <div className="flex gap-3">
          <div className="relative flex-1 md:w-64">
            <Search className="pointer-events-none absolute top-1/2 start-4 size-4 -translate-y-1/2 text-ink-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث عن منتج…"
              className="h-10 w-full rounded-full border border-ink-100/10 bg-ink-850 ps-11 pe-9 text-sm placeholder:text-ink-500 focus:border-ink-100/50 focus:outline-none"
            />
            {search && (
              <button onClick={() => setSearch("")} className="absolute top-1/2 end-3 -translate-y-1/2 text-ink-400 hover:text-ink-100" aria-label="مسح">
                <X className="size-4" />
              </button>
            )}
          </div>
          <div className="relative">
            <select
              value={sort}
              onChange={(e) => setParams({ sort: e.target.value === "newest" ? null : e.target.value })}
              className="h-10 cursor-pointer appearance-none rounded-full border border-ink-100/10 bg-ink-850 ps-4 pe-10 text-sm focus:border-ink-100/50 focus:outline-none"
              aria-label="الترتيب"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 end-4 size-4 -translate-y-1/2 text-ink-400" />
          </div>
        </div>
      </div>

      {data && (
        <p className="mb-8 text-sm text-ink-400">
          {data.total} منتج{isFetching && !isLoading ? " • جارٍ التحديث…" : ""}
        </p>
      )}

      <div className={cn("grid grid-cols-2 gap-x-5 gap-y-14 transition-opacity md:gap-x-8 lg:grid-cols-4", isFetching && !isLoading && "opacity-60")}>
        {isLoading
          ? Array.from({ length: 8 }, (_, i) => <ProductCardSkeleton key={i} />)
          : data?.items.map((product, i) => (
              <Reveal key={product.id} delay={(i % 4) * 80}>
                <ProductCard product={product} />
              </Reveal>
            ))}
      </div>

      {data && data.items.length === 0 && (
        <div className="flex flex-col items-center gap-4 py-24 text-center">
          <p className="font-display text-2xl">لا توجد نتائج</p>
          <p className="text-ink-400">جرّب كلمة بحث أخرى أو تصنيفاً مختلفاً.</p>
          <Button variant="outline" onClick={() => { setSearch(""); setParams({ category: null, q: null, sort: null }); }}>
            إعادة ضبط الفلاتر
          </Button>
        </div>
      )}

      {data && data.pageCount > 1 && (
        <nav className="mt-20 flex items-center justify-center gap-2" aria-label="الصفحات">
          {Array.from({ length: data.pageCount }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              onClick={() => {
                setParams({ page: p === 1 ? null : String(p) });
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className={cn(
                "size-11 rounded-full border font-latin text-lg transition-all",
                p === page ? "border-gold-300 text-gold-200" : "border-ink-100/15 text-ink-300 hover:border-ink-100/50",
              )}
            >
              {p}
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}
