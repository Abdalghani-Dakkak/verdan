"use client";

import { ArrowLeft, ArrowRight, Film, ImagePlus, Loader2, Star, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { errorMessage, mediaUrl } from "@/lib/api";
import { cn } from "@/lib/cn";
import { uploadFile } from "@/lib/queries";

const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/avif,image/gif";
const VIDEO_ACCEPT = "video/mp4,video/webm,video/quicktime";
const MAX_IMAGE_MB = 10;
const MAX_VIDEO_MB = 300;

function useDropzone(onFiles: (files: File[]) => void) {
  const [dragging, setDragging] = useState(false);
  return {
    dragging,
    bind: {
      onDragOver: (e: React.DragEvent) => {
        e.preventDefault();
        setDragging(true);
      },
      onDragLeave: () => setDragging(false),
      onDrop: (e: React.DragEvent) => {
        e.preventDefault();
        setDragging(false);
        onFiles(Array.from(e.dataTransfer.files));
      },
    },
  };
}

/* ───────────── Multiple product images ───────────── */
export function ImagesUploader({
  value,
  onChange,
  max = 8,
}: {
  value: string[];
  /** Receives an updater so parallel uploads never overwrite each other. */
  onChange: (update: (prev: string[]) => string[]) => void;
  max?: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ id: string; progress: number; preview: string }[]>([]);

  const handleFiles = async (files: File[]) => {
    const room = max - value.length - pending.length;
    const accepted = files
      .filter((f) => {
        if (!f.type.startsWith("image/")) {
          toast.error(`«${f.name}» ليس صورة`);
          return false;
        }
        if (f.size > MAX_IMAGE_MB * 1024 * 1024) {
          toast.error(`«${f.name}» أكبر من ${MAX_IMAGE_MB} ميغابايت`);
          return false;
        }
        return true;
      })
      .slice(0, Math.max(0, room));
    if (files.length > room) toast.message(`يمكن رفع ${max} صور كحد أقصى`);

    await Promise.all(
      accepted.map(async (file) => {
        const id = crypto.randomUUID();
        const preview = URL.createObjectURL(file);
        setPending((p) => [...p, { id, progress: 0, preview }]);
        try {
          const url = await uploadFile(file, "image", (progress) =>
            setPending((p) => p.map((x) => (x.id === id ? { ...x, progress } : x))),
          );
          onChange((prev) => [...prev, url]);
        } catch (err) {
          toast.error(errorMessage(err, "فشل رفع الصورة"));
        } finally {
          setPending((p) => p.filter((x) => x.id !== id));
          URL.revokeObjectURL(preview);
        }
      }),
    );
  };

  const { dragging, bind } = useDropzone(handleFiles);

  const move = (index: number, dir: -1 | 1) =>
    onChange((prev) => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {value.map((url, i) => (
          <div key={url} className="group relative aspect-[4/5] overflow-hidden rounded-2xl border hairline bg-ink-850">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={mediaUrl(url)} alt="" className="h-full w-full object-cover" />
            {i === 0 && (
              <span className="absolute top-2 start-2 inline-flex items-center gap-1 rounded-full bg-gold px-2 py-0.5 text-[11px] font-bold text-ink-950">
                <Star className="size-3 fill-current" /> الغلاف
              </span>
            )}
            <div className="absolute inset-x-0 bottom-0 flex justify-between gap-1 bg-gradient-to-t from-black/90 to-transparent p-2 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
              <div className="flex gap-1">
                <IconBtn label="تقديم" onClick={() => move(i, -1)} disabled={i === 0}>
                  <ArrowRight className="size-4" />
                </IconBtn>
                <IconBtn label="تأخير" onClick={() => move(i, 1)} disabled={i === value.length - 1}>
                  <ArrowLeft className="size-4" />
                </IconBtn>
              </div>
              <IconBtn label="حذف" danger onClick={() => onChange((prev) => prev.filter((u) => u !== url))}>
                <Trash2 className="size-4" />
              </IconBtn>
            </div>
          </div>
        ))}

        {pending.map((p) => (
          <div key={p.id} className="relative aspect-[4/5] overflow-hidden rounded-2xl border hairline">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.preview} alt="" className="h-full w-full object-cover opacity-40" />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
              <Loader2 className="size-6 animate-spin text-gold-300" />
              <span className="font-latin text-sm text-gold-100">{p.progress}%</span>
            </div>
          </div>
        ))}

        {value.length + pending.length < max && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            {...bind}
            className={cn(
              "flex aspect-[4/5] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed text-sm transition-colors",
              dragging ? "border-gold-300 bg-gold-300/10 text-gold-100" : "border-ink-100/15 text-ink-400 hover:border-gold-300/50 hover:text-gold-200",
            )}
          >
            <ImagePlus className="size-7" strokeWidth={1.4} />
            أضف صوراً
            <span className="text-[11px] text-ink-500">أو اسحبها هنا</span>
          </button>
        )}
      </div>
      <p className="text-xs text-ink-500">الصورة الأولى هي صورة الغلاف. JPG / PNG / WEBP حتى {MAX_IMAGE_MB} ميغابايت.</p>
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_ACCEPT}
        multiple
        hidden
        onChange={(e) => {
          handleFiles(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />
    </div>
  );
}

function IconBtn({ children, label, onClick, disabled, danger }: { children: React.ReactNode; label: string; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex size-8 items-center justify-center rounded-full bg-ink-950/80 text-ink-100 backdrop-blur transition-colors disabled:opacity-30",
        danger ? "hover:bg-danger hover:text-white" : "hover:bg-gold-300 hover:text-ink-950",
      )}
    >
      {children}
    </button>
  );
}

/* ───────────── Single file (video or poster image) ───────────── */
export function SingleFileUploader({
  kind,
  value,
  onChange,
  onUploadingChange,
}: {
  kind: "video" | "image";
  value: string | null;
  onChange: (url: string | null) => void;
  onUploadingChange?: (uploading: boolean) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const isVideo = kind === "video";
  const maxMb = isVideo ? MAX_VIDEO_MB : MAX_IMAGE_MB;

  const handle = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith(isVideo ? "video/" : "image/")) {
      toast.error(isVideo ? "يرجى اختيار ملف فيديو" : "يرجى اختيار صورة");
      return;
    }
    if (file.size > maxMb * 1024 * 1024) {
      toast.error(`حجم الملف أكبر من ${maxMb} ميغابايت`);
      return;
    }
    setProgress(0);
    onUploadingChange?.(true);
    try {
      const url = await uploadFile(file, kind, setProgress);
      onChange(url);
      toast.success(isVideo ? "تم رفع الفيديو" : "تم رفع الصورة");
    } catch (err) {
      toast.error(errorMessage(err, "فشل رفع الملف"));
    } finally {
      setProgress(null);
      onUploadingChange?.(false);
    }
  };

  const { dragging, bind } = useDropzone((files) => handle(files[0]));

  return (
    <div>
      {progress !== null ? (
        <div className={cn("flex flex-col items-center justify-center gap-4 rounded-2xl border hairline bg-ink-850 p-6", isVideo ? "aspect-video" : "aspect-[4/3]")}>
          <UploadCloud className="size-8 animate-pulse text-gold-300" strokeWidth={1.4} />
          <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-ink-700">
            <div className="h-full bg-gold transition-all duration-300" style={{ width: `${progress}%` }} />
          </div>
          <p className="font-latin text-lg text-gold-100">{progress}%</p>
          <p className="text-xs text-ink-400">لا تغلق الصفحة أثناء الرفع</p>
        </div>
      ) : value ? (
        <div className="group relative overflow-hidden rounded-2xl border hairline bg-black">
          {isVideo ? (
            <video src={mediaUrl(value)} controls className="aspect-video w-full" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={mediaUrl(value)} alt="" className="aspect-[4/3] w-full object-cover" />
          )}
          <div className="absolute top-3 end-3 flex gap-2">
            <button type="button" onClick={() => inputRef.current?.click()} className="rounded-full bg-ink-950/85 px-4 py-2 text-xs text-ink-100 backdrop-blur hover:bg-gold-300 hover:text-ink-950">
              استبدال
            </button>
            <button type="button" onClick={() => onChange(null)} className="rounded-full bg-ink-950/85 p-2 text-ink-100 backdrop-blur hover:bg-danger hover:text-white" aria-label="إزالة">
              <Trash2 className="size-4" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          {...bind}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed p-6 text-sm transition-colors",
            isVideo ? "aspect-video" : "aspect-[4/3]",
            dragging ? "border-gold-300 bg-gold-300/10 text-gold-100" : "border-ink-100/15 text-ink-400 hover:border-gold-300/50 hover:text-gold-200",
          )}
        >
          {isVideo ? <Film className="size-9" strokeWidth={1.3} /> : <ImagePlus className="size-8" strokeWidth={1.3} />}
          <span className="font-medium">{isVideo ? "اختر ملف فيديو أو اسحبه هنا" : "اختر صورة الغلاف"}</span>
          <span className="text-xs text-ink-500">
            {isVideo ? "MP4 / WEBM / MOV" : "JPG / PNG / WEBP"} — حتى {maxMb} ميغابايت
          </span>
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={isVideo ? VIDEO_ACCEPT : IMAGE_ACCEPT}
        hidden
        onChange={(e) => {
          handle(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
}
