"use client";

import { useSearchParams } from "next/navigation";
import { VideoForm } from "@/components/dashboard/VideoForm";

/** Supports /dashboard/videos/new?productId=... to pre-select a product. */
export function NewVideo() {
  const params = useSearchParams();
  return <VideoForm defaultProductId={params.get("productId") ?? undefined} />;
}
