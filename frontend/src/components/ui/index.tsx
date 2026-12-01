"use client";

import { Loader2, X } from "lucide-react";
import Link from "next/link";
import { forwardRef, useId } from "react";
import { useEscape, useLockBody } from "@/lib/hooks";
import { cn } from "@/lib/cn";

/* ───────────── Button ───────────── */
type Variant = "gold" | "outline" | "ghost" | "danger" | "dark";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  // Primary: flat gold on black — the one place gold is used as a fill.
  gold: "bg-gold-300 text-ink-950 font-medium hover:bg-gold-200",
  outline: "border border-ink-100/25 text-ink-100 hover:border-gold-300 hover:text-gold-200",
  ghost: "text-ink-300 hover:text-ink-100 hover:bg-ink-100/[0.05]",
  danger: "bg-danger/10 text-danger border border-danger/30 hover:bg-danger/20",
  dark: "bg-ink-800 text-ink-100 border border-ink-100/10 hover:border-ink-100/30",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-sm gap-2",
  md: "h-11 px-6 text-[15px] gap-2.5",
  lg: "h-14 px-9 text-base gap-3",
  icon: "h-10 w-10",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

export function buttonClass(variant: Variant = "gold", size: Size = "md", className?: string) {
  return cn(
    "inline-flex items-center justify-center rounded-full transition-all duration-500 ease-[var(--ease-luxe)] select-none",
    "disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap",
    variants[variant],
    sizes[size],
    className,
  );
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "gold", size = "md", loading, className, children, disabled, type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={buttonClass(variant, size, className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
});

export function ButtonLink({
  href,
  variant = "gold",
  size = "md",
  className,
  children,
  ...props
}: { href: string; variant?: Variant; size?: Size } & Omit<
  React.AnchorHTMLAttributes<HTMLAnchorElement>,
  "href"
>) {
  return (
    <Link href={href} className={buttonClass(variant, size, className)} {...props}>
      {children}
    </Link>
  );
}

/* ───────────── Form fields ───────────── */
const fieldBase =
  "w-full rounded-xl bg-ink-850 border border-ink-100/[0.12] px-4 text-ink-100 placeholder:text-ink-500 transition-colors duration-300 focus:outline-none focus:border-gold-400/60 focus:bg-ink-800 disabled:opacity-60";

export function Field({
  label,
  hint,
  error,
  required,
  children,
  className,
  htmlFor,
}: {
  label?: string;
  hint?: string;
  error?: string | null;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
  htmlFor?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {label && (
        <label htmlFor={htmlFor} className="text-sm font-medium text-ink-200">
          {label}
          {required && <span className="text-gold-400 ms-1">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs text-danger">{error}</p>
      ) : hint ? (
        <p className="text-xs text-ink-400">{hint}</p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cn(fieldBase, "h-12", className)} {...props} />;
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return <textarea ref={ref} className={cn(fieldBase, "py-3 min-h-28 resize-y leading-relaxed", className)} {...props} />;
  },
);

export const Select = forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, children, ...props }, ref) {
    return (
      <select ref={ref} className={cn(fieldBase, "h-12 appearance-none cursor-pointer bg-no-repeat", className)} {...props}>
        {children}
      </select>
    );
  },
);

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex items-center justify-between gap-4 rounded-xl border border-ink-100/[0.06] bg-ink-850 px-4 py-3 cursor-pointer transition-colors hover:border-gold-300/20",
        disabled && "opacity-60 pointer-events-none",
      )}
    >
      <span className="flex flex-col gap-0.5">
        {label && <span className="text-sm font-medium text-ink-100">{label}</span>}
        {description && <span className="text-xs text-ink-400">{description}</span>}
      </span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300",
          checked ? "bg-gold-400" : "bg-ink-600",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-5 rounded-full bg-ink-950 shadow transition-all duration-300",
            checked ? "start-[22px]" : "start-0.5",
          )}
        />
      </button>
    </label>
  );
}

/* ───────────── Feedback ───────────── */
export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("size-6 animate-spin text-gold-300", className)} />;
}

export function Badge({
  children,
  tone = "gold",
  className,
}: {
  children: React.ReactNode;
  tone?: "gold" | "muted" | "success" | "danger";
  className?: string;
}) {
  const tones = {
    gold: "bg-gold-400/10 text-gold-200 border-gold-400/25",
    muted: "bg-ink-100/[0.04] text-ink-300 border-ink-100/10",
    success: "bg-success/10 text-success border-success/25",
    danger: "bg-danger/10 text-danger border-danger/25",
  };
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium", tones[tone], className)}>
      {children}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-ink-100/[0.04]", className)} />;
}

/* ───────────── Modal ───────────── */
export function Modal({
  open,
  onClose,
  title,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  useLockBody(open);
  useEscape(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <button
        aria-label="إغلاق"
        className="absolute inset-0 bg-black/75 backdrop-blur-sm animate-[fade-up_.3s_ease]"
        onClick={onClose}
      />
      <div
        className={cn(
          "relative w-full max-w-md rounded-3xl border hairline bg-ink-850 p-6 shadow-2xl animate-fade-up",
          className,
        )}
      >
        {title && (
          <div className="mb-5 flex items-center justify-between gap-4">
            <h3 className="font-display text-xl text-ink-100">{title}</h3>
            <button onClick={onClose} className="text-ink-400 hover:text-gold-200 transition-colors" aria-label="إغلاق">
              <X className="size-5" />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "حذف",
  loading,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  loading?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-ink-300 leading-relaxed">{message}</p>
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="ghost" onClick={onClose}>
          إلغاء
        </Button>
        <Button variant="danger" onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
