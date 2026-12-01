"use client";

import { ArrowLeft, X } from "lucide-react";
import Link from "next/link";
import { mediaUrl } from "@/lib/api";
import { useEscape, useLockBody } from "@/lib/hooks";
import type { Video } from "@/lib/types";
import { Price } from "./primitives";

export function VideoModal({ video, onClose }: { video: Video | null; onClose: () => void }) {
  useLockBody(!!video);
  useEscape(!!video, onClose);
  if (!video) return null;

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={video.title}>
      <button aria-label="إغلاق" onClick={onClose} className="absolute inset-0 bg-black/90 backdrop-blur-md" />
      <div className="relative flex max-h-full w-full max-w-5xl animate-fade-up flex-col overflow-hidden bg-ink-900 md:flex-row">
        <div className="flex flex-1 items-center justify-center bg-black">
          <video
            key={video.id}
            src={mediaUrl(video.videoUrl)}
            poster={mediaUrl(video.posterUrl)}
            controls
            autoPlay
            playsInline
            className="max-h-[70vh] w-full md:max-h-[85vh]"
          />
        </div>
        <div className="flex flex-col gap-4 p-6 md:w-80 md:p-8">
          <button onClick={onClose} className="absolute top-4 end-4 z-10 flex size-10 items-center justify-center rounded-full bg-ink-950/80 text-ink-200 hover:text-ink-100" aria-label="إغلاق">
            <X className="size-5" />
          </button>
          <h3 className="font-display text-2xl leading-snug">{video.title}</h3>
          {video.description && <p className="whitespace-pre-line text-sm leading-relaxed text-ink-300">{video.description}</p>}
          {video.product && (
            <Link
              href={`/products/${encodeURIComponent(video.product.slug)}`}
              onClick={onClose}
              className="mt-auto flex items-center justify-between gap-3 border hairline p-4 transition-colors hover:border-ink-100/40"
            >
              <div>
                <p className="text-xs text-gold-400">المنتج في الفيديو</p>
                <p className="mt-1 font-display text-lg">{video.product.name}</p>
                <Price value={video.product.price} size="sm" showSecondary={false} className="mt-1 items-start" />
              </div>
              <ArrowLeft className="size-5 text-ink-100" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
