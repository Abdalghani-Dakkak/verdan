"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { Button, Field, Input } from "@/components/ui";
import { api, errorMessage, tokenStore } from "@/lib/api";
import { qk } from "@/lib/queries";
import type { Admin } from "@/lib/types";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const client = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const next = params.get("next");
  const target = next && next.startsWith("/dashboard") && !next.startsWith("/dashboard/login") ? next : "/dashboard";

  useEffect(() => {
    if (tokenStore.get()) router.replace(target);
  }, [router, target]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { data } = await api.post<{ accessToken: string; admin: Admin }>("/auth/login", { email, password });
      tokenStore.set(data.accessToken);
      client.setQueryData(qk.admin.me, data.admin);
      router.replace(target);
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  };

  return (
    <div className="relative w-full max-w-md animate-fade-up">
      <div className="mb-10 flex flex-col items-center gap-4 text-center">
        <Logo className="[&_img]:h-16 [&_span]:text-3xl" />
        <p className="text-sm tracking-[0.3em] text-ink-400">لوحة التحكم</p>
      </div>
      <form onSubmit={submit} className="rounded-[2rem] border hairline bg-ink-850/80 p-8 shadow-2xl backdrop-blur-xl">
        <h1 className="mb-2 font-display text-3xl">مرحباً بعودتك</h1>
        <p className="mb-8 text-sm text-ink-400">سجّل الدخول لإدارة المنتجات والفيديوهات.</p>
        <div className="space-y-5">
          <Field label="البريد الإلكتروني" htmlFor="email">
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 start-4 size-4 -translate-y-1/2 text-ink-500" />
              <Input id="email" type="email" required dir="ltr" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="ps-11 text-right" />
            </div>
          </Field>
          <Field label="كلمة المرور" htmlFor="password">
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 start-4 size-4 -translate-y-1/2 text-ink-500" />
              <Input
                id="password"
                type={show ? "text" : "password"}
                required
                dir="ltr"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="ps-11 pe-11 text-right"
              />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute top-1/2 end-4 -translate-y-1/2 text-ink-500 hover:text-gold-200" aria-label={show ? "إخفاء" : "إظهار"}>
                {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </Field>
        </div>
        {error && <p className="mt-5 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>}
        <Button type="submit" size="lg" loading={loading} className="mt-8 w-full">
          تسجيل الدخول
        </Button>
      </form>
    </div>
  );
}
