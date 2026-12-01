"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  ExternalLink,
  Film,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  Tags,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { Spinner } from "@/components/ui";
import { tokenStore } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useMe } from "@/lib/queries";

const NAV = [
  { href: "/dashboard", label: "نظرة عامة", Icon: LayoutDashboard, exact: true },
  { href: "/dashboard/orders", label: "الطلبات", Icon: ShoppingBag },
  { href: "/dashboard/products", label: "المنتجات", Icon: Package },
  { href: "/dashboard/videos", label: "الفيديوهات", Icon: Film },
  { href: "/dashboard/categories", label: "التصنيفات", Icon: Tags },
  { href: "/dashboard/settings", label: "الإعدادات", Icon: Settings },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const client = useQueryClient();
  const [hasToken, setHasToken] = useState<boolean | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const token = tokenStore.get();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- token lives in localStorage
    setHasToken(!!token);
    if (!token) router.replace(`/dashboard/login?next=${encodeURIComponent(pathname)}`);
  }, [router, pathname]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- close the drawer on navigation
  useEffect(() => setMenuOpen(false), [pathname]);

  const me = useMe(!!hasToken);

  const logout = () => {
    tokenStore.clear();
    client.removeQueries({ queryKey: ["admin"] });
    router.replace("/dashboard/login");
  };

  if (me.isError) {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-4 text-center">
        <p className="font-display text-2xl">تعذّر الاتصال بالخادم</p>
        <p className="text-sm text-ink-400">تأكد من تشغيل الـ API ثم أعد المحاولة.</p>
        <button onClick={() => me.refetch()} className="rounded-full border border-gold-300/40 px-6 py-2 text-gold-200">
          إعادة المحاولة
        </button>
      </div>
    );
  }

  if (!hasToken || me.isLoading || !me.data) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <Spinner />
      </div>
    );
  }

  const isActive = (href: string, exact?: boolean) => (exact ? pathname === href : pathname.startsWith(href));

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-20 items-center justify-between border-b hairline px-6">
        <Link href="/dashboard">
          <Logo className="[&_span]:text-lg [&_img]:h-8" />
        </Link>
        <button className="text-ink-400 lg:hidden" onClick={() => setMenuOpen(false)} aria-label="إغلاق">
          <X className="size-5" />
        </button>
      </div>
      <nav className="flex-1 space-y-1 p-4">
        {NAV.map(({ href, label, Icon, exact }) => {
          const active = isActive(href, exact);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl px-4 py-3 text-[15px] transition-all duration-300",
                active ? "bg-gold-300/10 text-gold-100" : "text-ink-300 hover:bg-ink-100/[0.03] hover:text-ink-100",
              )}
            >
              {active && <span className="absolute inset-y-2 start-0 w-0.5 rounded-full bg-gold-300" />}
              <Icon className={cn("size-5", active ? "text-gold-300" : "text-ink-500 group-hover:text-ink-300")} strokeWidth={1.6} />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="space-y-1 border-t hairline p-4">
        <a href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-ink-300 transition-colors hover:bg-ink-100/[0.03] hover:text-gold-200">
          <ExternalLink className="size-4" />
          عرض المتجر
        </a>
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-ink-300 transition-colors hover:bg-danger/10 hover:text-danger">
          <LogOut className="size-4" />
          تسجيل الخروج
        </button>
        <div className="mt-3 flex items-center gap-3 rounded-xl bg-ink-850 px-4 py-3">
          <span className="flex size-9 items-center justify-center rounded-full bg-gold font-display text-ink-950">
            {me.data.name.trim().charAt(0)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm">{me.data.name}</p>
            <p className="truncate text-xs text-ink-500" dir="ltr">{me.data.email}</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-svh bg-ink-950">
      <aside className="sticky top-0 hidden h-svh w-72 shrink-0 border-e hairline bg-ink-900 lg:block">{sidebar}</aside>

      {/* Mobile drawer */}
      <div className={cn("fixed inset-0 z-50 lg:hidden", !menuOpen && "pointer-events-none")}>
        <div className={cn("absolute inset-0 bg-black/70 transition-opacity", menuOpen ? "opacity-100" : "opacity-0")} onClick={() => setMenuOpen(false)} />
        <aside className={cn("absolute inset-y-0 start-0 w-72 border-e hairline bg-ink-900 transition-transform duration-500", menuOpen ? "translate-x-0" : "translate-x-full")}>
          {sidebar}
        </aside>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b hairline bg-ink-950/80 px-5 backdrop-blur-xl lg:hidden">
          <button onClick={() => setMenuOpen(true)} className="flex size-10 items-center justify-center rounded-full border hairline" aria-label="القائمة">
            <Menu className="size-5" />
          </button>
          <Logo showName={false} className="[&_img]:h-8" />
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 md:px-10 md:py-12">{children}</main>
      </div>
    </div>
  );
}
