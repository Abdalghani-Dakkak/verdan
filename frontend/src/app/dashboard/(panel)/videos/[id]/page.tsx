import { Suspense } from "react";
import { Spinner } from "@/components/ui";
import { EditVideo } from "./EditVideo";

export default function EditVideoPage() {
  return (
    <Suspense fallback={<div className="flex justify-center py-24"><Spinner /></div>}>
      <EditVideo />
    </Suspense>
  );
}
