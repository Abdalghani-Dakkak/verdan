"use client";

import { ChevronLeft, Package, ShieldCheck, Truck } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ProductCard } from "@/components/store/ProductCard";
import { Price, ProductImage, QuantityControl, Reveal, SectionHeading } from "@/components/store/primitives";
import { ReelCard } from "@/components/store/home/Sections";
import { VideoModal } from "@/components/store/VideoModal";
import { Button, ButtonLink } from "@/components/ui";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/cn";
import { discountPercent } from "@/lib/format";
import { useProduct, useProducts } from "@/lib/queries";
import type { Product, Video } from "@/lib/types";

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function ProductView() {
  const params = useParams<{ slug: string }>();
  const slug = safeDecode(params.slug);
  const { data: product, isLoading, isError } = useProduct(slug);

  if (isLoading) return <div className="min-h-[60vh]" />;
  if (isError || !product) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-5 px-5 text-center">
        <p className="font-latin text-7xl text-ink-300">404</p>
        <h1 className="font-display text-3xl">المنتج غير متوفر</h1>
        <p className="text-ink-400">ربما تمت إزالته أو تغيّر رابطه.</p>
        <ButtonLink href="/shop" variant="outline">العودة إلى المتجر</ButtonLink>
      </div>
    );
  }
  return <ProductDetails key={product.id} product={product} />;
}

function ProductDetails({ product }: { product: Product }) {
  const router = useRouter();
  const cart = useCart();
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [activeVideo, setActiveVideo] = useState<Video | null>(null);
  const soldOut = product.stock <= 0;
  const off = discountPercent(product.price, product.compareAtPrice);
  const images = product.images.length ? product.images : [null];
  const videos = (product.videos ?? []).map((v) => ({ ...v, product }));

  const related = useProducts({ category: product.category?.slug, limit: 5 }, !!product.category);
  const relatedItems = related.data?.items.filter((p) => p.id !== product.id).slice(0, 4) ?? [];

  const addToCart = () => {
    cart.add(product, quantity);
    toast.success(`أُضيف «${product.name}» إلى السلة`, { action: { label: "عرض السلة", onClick: cart.open } });
  };

  return (
    <>
      <div className="mx-auto max-w-7xl px-5 py-10 md:px-8 md:py-16">
        <nav className="mb-10 flex items-center gap-2 text-sm text-ink-400" aria-label="مسار التنقل">
          <Link href="/" className="hover:text-ink-100">الرئيسية</Link>
          <ChevronLeft className="size-3.5" />
          <Link href="/shop" className="hover:text-ink-100">المتجر</Link>
          {product.category && (
            <>
              <ChevronLeft className="size-3.5" />
              <Link href={`/shop?category=${encodeURIComponent(product.category.slug)}`} className="hover:text-ink-100">
                {product.category.name}
              </Link>
            </>
          )}
        </nav>

        <div className="grid gap-12 md:grid-cols-2 lg:gap-20">
          {/* Gallery */}
          <div className="md:sticky md:top-28 md:self-start">
            <div className="relative bg-ink-800">
              <ProductImage key={activeImage} src={images[activeImage]} alt={product.name} className="aspect-[4/5] animate-fade-in" />
              {off && (
                <span className="absolute top-4 start-4 bg-ink-900 px-3 py-1.5 font-latin text-sm font-semibold text-ink-100" dir="ltr">
                  -{off}%
                </span>
              )}
            </div>
            {images.length > 1 && (
              <div className="mt-4 flex gap-3">
                {images.map((src, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImage(i)}
                    className={cn("overflow-hidden border-b-2 pb-1 transition-all", i === activeImage ? "border-ink-100" : "border-transparent opacity-50 hover:opacity-100")}
                    aria-label={`صورة ${i + 1}`}
                  >
                    <ProductImage src={src} alt={product.name} className="h-24 w-20" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex flex-col">
            {product.category && <p className="eyebrow mb-4">{product.category.name}</p>}
            <h1 className="animate-fade-up font-display text-4xl leading-[1.3] text-ink-100 md:text-6xl">{product.name}</h1>
            {product.size && <p className="mt-3 text-ink-400">{product.size}</p>}
            <Price value={product.price} compareAt={product.compareAtPrice} size="lg" className="mt-8 items-start" />

            {product.shortDescription && <p className="mt-8 text-base leading-loose text-ink-300 md:text-lg">{product.shortDescription}</p>}

            <div className="mt-10 flex flex-wrap items-center gap-4 border-y hairline py-8">
              {!soldOut && <QuantityControl value={quantity} onChange={setQuantity} max={product.stock} />}
              <Button size="lg" onClick={addToCart} disabled={soldOut} className="flex-1">
                {soldOut ? "نفدت الكمية" : "أضف إلى السلة"}
              </Button>
              {!soldOut && (
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => {
                    cart.add(product, quantity);
                    router.push("/checkout");
                  }}
                  className="flex-1"
                >
                  اطلب الآن
                </Button>
              )}
            </div>
            {!soldOut && product.stock <= 5 && (
              <p className="mt-4 text-sm text-gold-400">بقي {product.stock} فقط في المخزون</p>
            )}

            <ul className="mt-8 grid gap-3 sm:grid-cols-3">
              {[
                { Icon: Truck, text: "توصيل لجميع المحافظات" },
                { Icon: ShieldCheck, text: "منتجات أصلية مضمونة" },
                { Icon: Package, text: "تغليف فاخر" },
              ].map(({ Icon, text }) => (
                <li key={text} className="flex items-center gap-3 text-sm text-ink-300">
                  <Icon className="size-5 shrink-0 text-gold-400" strokeWidth={1.4} />
                  {text}
                </li>
              ))}
            </ul>

            {product.description && (
              <div className="mt-12 border-t hairline pt-10">
                <h2 className="mb-4 font-display text-2xl text-ink-100">التفاصيل</h2>
                <p className="whitespace-pre-line leading-loose text-ink-300">{product.description}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {videos.length > 0 && (
        <section className="surface-dark py-20 md:py-28">
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <SectionHeading title={`شاهد ${product.name}`} />
            <div className="no-scrollbar flex gap-5 overflow-x-auto pb-2">
              {videos.map((video) => (
                <ReelCard key={video.id} video={video} onOpen={() => setActiveVideo(video)} />
              ))}
            </div>
          </div>
          <VideoModal video={activeVideo} onClose={() => setActiveVideo(null)} />
        </section>
      )}

      {relatedItems.length > 0 && (
        <section className="mx-auto max-w-7xl border-t hairline px-5 py-24 md:px-8">
          <SectionHeading title="من التصنيف نفسه" />
          <div className="grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-6 lg:grid-cols-4">
            {relatedItems.map((p, i) => (
              <Reveal key={p.id} delay={i * 80}>
                <ProductCard product={p} />
              </Reveal>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
