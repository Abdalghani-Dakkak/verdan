"use client";

import { useState } from "react";
import { ReelCard } from "@/components/store/home/Sections";
import { PageHero } from "@/components/store/PageHero";
import { Reveal } from "@/components/store/primitives";
import { VideoModal } from "@/components/store/VideoModal";
import { Skeleton } from "@/components/ui";
import { useVideos } from "@/lib/queries";
import type { Video } from "@/lib/types";

export default function VideosPage() {
  const { data, isLoading } = useVideos({ limit: 60 });
  const [active, setActive] = useState<Video | null>(null);

  return (
    <>
      <PageHero title="الفيديوهات" description="شاهد المنتجات قبل أن تطلبها." />
      <div className="mx-auto max-w-7xl px-5 py-16 md:px-8">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
          {isLoading
            ? Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="aspect-[9/16] rounded-none" />)
            : data?.items.map((video, i) => (
                <Reveal key={video.id} delay={(i % 4) * 80}>
                  <ReelCard video={video} onOpen={() => setActive(video)} className="w-full" />
                </Reveal>
              ))}
        </div>
        {data && data.items.length === 0 && (
          <p className="py-24 text-center text-ink-400">لا توجد فيديوهات بعد.</p>
        )}
      </div>
      <VideoModal video={active} onClose={() => setActive(null)} />
    </>
  );
}
