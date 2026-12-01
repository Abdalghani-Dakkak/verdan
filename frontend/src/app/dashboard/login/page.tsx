import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "تسجيل الدخول — لوحة التحكم" };

export default function LoginPage() {
  return (
    <main className="relative flex min-h-svh items-center justify-center overflow-hidden px-5 py-12">
      <div className="pointer-events-none absolute -top-40 left-1/2 size-[40rem] -translate-x-1/2 rounded-full bg-gold-500/10 blur-[140px]" />
      <div className="pointer-events-none absolute bottom-0 left-1/2 h-[70vh] w-[34rem] -translate-x-1/2 arch border border-gold-300/[0.07]" />
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
