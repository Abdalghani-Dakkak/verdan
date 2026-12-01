import Link from "next/link";
import { LogoMark } from "@/components/brand/Logo";

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 px-5 text-center">
      <LogoMark className="h-20" />
      <p className="font-latin text-8xl text-ink-300">404</p>
      <h1 className="font-display text-3xl">الصفحة غير موجودة</h1>
      <p className="text-ink-400">الرابط الذي تبحث عنه غير متوفر.</p>
      <Link
        href="/"
        className="mt-4 rounded-full border border-ink-100/25 px-8 py-3 text-ink-100 transition-colors hover:border-ink-100"
      >
        العودة للرئيسية
      </Link>
    </main>
  );
}
