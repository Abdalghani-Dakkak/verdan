"use client";

import { Hero } from "@/components/store/home/Hero";
import {
  BrandStory,
  CategoriesStrip,
  ContactBand,
  FeaturedProducts,
  HowToOrder,
  VideoReels,
} from "@/components/store/home/Sections";
import { Showcase } from "@/components/store/home/Showcase";
import { useVideos } from "@/lib/queries";

export default function HomePage() {
  const showcase = useVideos({ showcase: true, limit: 6 });
  const reels = useVideos({ limit: 12 });
  const showcaseVideos = showcase.data?.items ?? [];

  return (
    <>
      <Hero video={showcaseVideos[0]} />
      <Showcase videos={showcaseVideos} />
      <div className="relative z-20 bg-ink-900">
        <FeaturedProducts />
        <BrandStory />
        <CategoriesStrip />
        <VideoReels videos={reels.data?.items ?? []} />
        <HowToOrder />
        <ContactBand />
      </div>
    </>
  );
}
