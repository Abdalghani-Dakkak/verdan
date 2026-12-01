"use client";

import { useParams } from "next/navigation";
import { VideoForm } from "@/components/dashboard/VideoForm";
import { ButtonLink, Spinner } from "@/components/ui";
import { useAdminVideo } from "@/lib/queries";

export function EditVideo() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, isError } = useAdminVideo(id);

  if (isLoading) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (isError || !data) {
    return (
      <div className="flex flex-col items-center gap-4 py-24 text-center">
        <p className="font-display text-2xl">الفيديو غير موجود</p>
        <ButtonLink href="/dashboard/videos" variant="outline">العودة إلى الفيديوهات</ButtonLink>
      </div>
    );
  }
  return <VideoForm key={data.id} video={data} />;
}
