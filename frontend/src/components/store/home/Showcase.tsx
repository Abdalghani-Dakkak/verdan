"use client";

import { ArrowLeft, Plus, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { mediaUrl } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { pad2 } from "@/lib/format";
import type { Video } from "@/lib/types";
import { Price } from "../primitives";

/**
 * Full-screen "chapters": each showcase video is a sticky section, so the next
 * chapter slides over the previous one as the visitor scrolls.
 */
export function Showcase({ videos }: { videos: Video[] }) {
  if (!videos.length) return null;
  return (
    <section id="stories" className="surface-dark relative">
      {videos.map((video, index) => (
        <Chapter key={video.id} video={video} index={index} total={videos.length} />
      ))}
    </section>
  );
}

function Chapter({ video, index, total }: { video: Video; index: number; total: number }) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);
  const [muted, setMuted] = useState(true);
  const cart = useCart();
  const product = video.product;

  // Play only while on screen; pause when hidden (also when the route is hidden).
  useEffect(() => {
    const section = sectionRef.current;
    const el = videoRef.current;
    if (!section || !el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting);
        if (entry.isIntersecting) el.play().catch(() => {});
        else el.pause();
      },
      { threshold: 0.45 },
    );
    observer.observe(section);
    return () => {
      observer.disconnect();
      el.pause();
    };
  }, []);

  const toggleSound = () => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setMuted(el.muted);
  };

  return (
    <div ref={sectionRef} className="sticky top-0 h-svh overflow-hidden bg-ink-950" style={{ zIndex: index + 1 }}>
      <video
        ref={videoRef}
        src={mediaUrl(video.videoUrl)}
        poster={mediaUrl(video.posterUrl)}
        muted
        loop
        playsInline
        preload="metadata"
        className={`absolute inset-0 h-full w-full object-cover transition-transform duration-[2.5s] ease-[var(--ease-luxe)] ${visible ? "scale-100" : "scale-110"}`}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/30 to-ink-950/40" />
      <div className="absolute inset-0 bg-gradient-to-l from-ink-950/80 via-transparent to-transparent" />

      {/* Chapter rail */}
      <div className="absolute top-1/2 end-6 hidden -translate-y-1/2 flex-col items-center gap-3 md:flex">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`w-px transition-all duration-700 ${i === index ? "h-12 bg-gold-400" : "h-5 bg-white/20"}`} />
        ))}
      </div>

      <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-5 pb-16 md:px-8 md:pb-24">
        <div
          className={`max-w-2xl transition-all duration-[1.2s] ease-[var(--ease-luxe)] ${visible ? "translate-y-0 opacity-100" : "translate-y-12 opacity-0"}`}
        >
          <div className="mb-6 flex items-center gap-4" dir="ltr" style={{ justifyContent: "flex-end" }}>
            <span className="font-latin text-sm tracking-[0.3em] text-ink-300">/ {pad2(total)}</span>
            <span className="font-latin text-6xl font-light italic text-ink-100 leading-none md:text-7xl">{pad2(index + 1)}</span>
          </div>
          <h2 className="font-display text-4xl leading-tight md:text-6xl">{video.title}</h2>
          {(video.description || product?.shortDescription) && (
            <p className="mt-5 max-w-xl text-lg leading-loose text-ink-200">
              {video.description || product?.shortDescription}
            </p>
          )}

          {product && (
            <div className="mt-10 flex flex-wrap items-center gap-6">
              <Price value={product.price} compareAt={product.compareAtPrice} size="lg" className="items-start" />
              <div className="flex gap-3">
                <Button
                  size="lg"
                  disabled={product.stock <= 0}
                  onClick={() => {
                    cart.add(product);
                    toast.success(`أُضيف «${product.name}» إلى السلة`, { action: { label: "عرض السلة", onClick: cart.open } });
                  }}
                >
                  <Plus className="size-5" />
                  {product.stock > 0 ? "أضف إلى السلة" : "نفدت الكمية"}
                </Button>
                <Link
                  href={`/products/${encodeURIComponent(product.slug)}`}
                  className="flex size-14 items-center justify-center rounded-full border border-white/20 text-ink-100 transition-colors hover:border-gold-300 hover:text-gold-200"
                  aria-label="عرض المنتج"
                >
                  <ArrowLeft className="size-5" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      <button
        onClick={toggleSound}
        className="absolute bottom-6 start-5 flex size-11 items-center justify-center rounded-full border border-white/15 bg-ink-950/50 text-ink-200 backdrop-blur transition-colors hover:text-white md:start-8"
        aria-label={muted ? "تشغيل الصوت" : "كتم الصوت"}
      >
        {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
      </button>
    </div>
  );
}
