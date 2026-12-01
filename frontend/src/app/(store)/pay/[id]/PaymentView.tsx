"use client";

import { AlertTriangle, CheckCircle2, Clock, Copy, XCircle } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PageHero } from "@/components/store/PageHero";
import { ProductImage } from "@/components/store/primitives";
import { Button, ButtonLink, Input, Spinner } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { formatPrice, pad2 } from "@/lib/format";
import { usePublicOrder, useRenewOrder, useSettings, useSimulatePayment, useVerifyOrderPayment } from "@/lib/queries";
import type { PublicOrder } from "@/lib/types";

const STEP_NUMERALS = ["١", "٢", "٣"];
const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const CLEARED_KEY = "verdan-paid-orders";

function Amount({ value, className }: { value: number; className?: string }) {
  return (
    <span className={className}>
      <span dir="ltr">{whole.format(value)}</span> ل.س
    </span>
  );
}

function copy(text: string, label: string) {
  navigator.clipboard?.writeText(text).then(
    () => toast.success(`تم نسخ ${label}`),
    () => toast.error("تعذّر النسخ، انسخه يدوياً"),
  );
}

/** Empties the cart once per paid order (not again if the customer reopens the link later). */
function useClearCartWhenPaid(order?: PublicOrder) {
  const { clear, hydrated } = useCart();
  const settled = order && (order.paymentStatus === "paid" || order.paymentStatus === "partial");
  useEffect(() => {
    if (!settled || !hydrated || !order) return;
    try {
      const done: string[] = JSON.parse(localStorage.getItem(CLEARED_KEY) ?? "[]");
      if (done.includes(order.id)) return;
      localStorage.setItem(CLEARED_KEY, JSON.stringify([...done, order.id].slice(-20)));
    } catch {}
    clear();
  }, [settled, hydrated, order, clear]);
}

function useCountdown(until?: string | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!until) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [until]);
  if (!until) return null;
  const left = Math.max(0, Math.floor((new Date(until).getTime() - now) / 1000));
  return { left, label: `${pad2(Math.floor(left / 60))}:${pad2(left % 60)}` };
}

export function PaymentView() {
  const { id } = useParams<{ id: string }>();
  const { data: order, isLoading, isError, refetch } = usePublicOrder(id);
  useClearCartWhenPaid(order);

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (isError || !order) {
    return (
      <>
        <PageHero title="الدفع عبر شام كاش" />
        <div className="flex flex-col items-center gap-5 px-5 py-24 text-center">
          <p className="font-display text-2xl">لم نجد هذا الطلب</p>
          <p className="max-w-md text-ink-400">تأكد من الرابط، أو ارجع إلى السلة وأنشئ طلب دفع جديداً.</p>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => refetch()}>
              أعد المحاولة
            </Button>
            <ButtonLink href="/checkout">العودة إلى السلة</ButtonLink>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHero title="الدفع عبر شام كاش" description={`طلب رقم ${order.code}`} />
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:px-8 lg:grid-cols-[1fr_24rem]">
        <section className="border hairline bg-ink-850 p-5 md:p-10">
          {order.isTest && order.paymentStatus === "pending" && <TestModeBanner id={order.id} />}
          {order.paymentStatus === "pending" && <Pending order={order} />}
          {order.paymentStatus === "paid" && <Paid order={order} />}
          {order.paymentStatus === "partial" && <Partial order={order} />}
          {order.paymentStatus === "expired" && <Expired order={order} />}
          {order.paymentStatus === "cancelled" && <Cancelled />}
        </section>
        <Summary order={order} />
      </div>
    </>
  );
}

/* ───────────── States ───────────── */

function Pending({ order }: { order: PublicOrder }) {
  const countdown = useCountdown(order.expiresAt);
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b hairline pb-8">
        <div>
          <p className="text-sm text-ink-400">المبلغ المطلوب</p>
          <Amount value={order.amount} className="mt-1 block font-display text-5xl text-ink-100" />
        </div>
        {countdown && (
          <p className="flex items-center gap-2 text-sm text-ink-300">
            <Clock className="size-4 text-gold-300" />
            تنتهي المهلة خلال <span className="font-latin text-base text-ink-100" dir="ltr">{countdown.label}</span>
          </p>
        )}
      </div>

      <ol className="mt-8 space-y-8">
        <Step index={0} title="افتح تطبيق شام كاش وابدأ تحويلاً جديداً" />
        <Step index={1} title="حوّل المبلغ كاملاً إلى هذا الحساب">
          <div className="mt-4 flex flex-col items-start gap-3 border hairline bg-ink-900 p-4 sm:flex-row sm:justify-between sm:gap-4">
            <div className="min-w-0">
              {order.receiverName && <p className="text-ink-100">{order.receiverName}</p>}
              <p className="mt-1 break-all font-latin text-lg text-ink-200" dir="ltr">
                {order.receiverAddress}
              </p>
            </div>
            <CopyButton text={order.receiverAddress ?? ""} label="عنوان الحساب" />
          </div>
        </Step>
        <Step index={2} title="اكتب رقم الطلب في خانة الملاحظة">
          <div className="mt-4 flex flex-col items-start gap-3 border border-gold-300/40 bg-ink-900 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <p className="whitespace-nowrap font-latin text-3xl tracking-wide text-gold-200" dir="ltr">
              {order.paymentNote}
            </p>
            <CopyButton text={order.paymentNote} label="رقم الطلب" />
          </div>
          <p className="mt-3 text-sm text-ink-400">اكتبه كما هو تماماً: به نتعرّف على دفعتك ونؤكد طلبك تلقائياً.</p>
        </Step>
      </ol>

      <div className="mt-10 flex items-center gap-3 border-t hairline pt-8 text-ink-300">
        <Spinner className="size-5" />
        <p className="text-sm leading-relaxed">
          بانتظار وصول الدفعة. تتحدّث هذه الصفحة وحدها، أبقِها مفتوحة حتى يظهر التأكيد.
        </p>
      </div>

      <ForgotNote order={order} />
    </>
  );
}

function Paid({ order }: { order: PublicOrder }) {
  return (
    <div className="flex flex-col items-start">
      <CheckCircle2 className="size-14 text-gold-300" strokeWidth={1.2} />
      <h2 className="mt-6 font-display text-4xl">وصلت دفعتك، شكراً لك</h2>
      <p className="mt-4 max-w-lg leading-loose text-ink-300">
        طلبك رقم <span className="font-latin text-ink-100" dir="ltr">{order.code}</span> مؤكَّد ومدفوع
        (<Amount value={order.amountPaid} />). سنتواصل معك على رقمك لترتيب موعد التوصيل.
      </p>
      <ButtonLink href="/shop" className="mt-10">
        متابعة التسوق
      </ButtonLink>
    </div>
  );
}

function Partial({ order }: { order: PublicOrder }) {
  return (
    <div className="flex flex-col items-start">
      <AlertTriangle className="size-14 text-gold-300" strokeWidth={1.2} />
      <h2 className="mt-6 font-display text-4xl">وصلنا جزء من المبلغ</h2>
      <p className="mt-4 max-w-lg leading-loose text-ink-300">
        استلمنا <Amount value={order.amountPaid} className="text-ink-100" /> من أصل <Amount value={order.amount} />،
        والمتبقي <Amount value={order.amountRemaining} className="text-ink-100" />. سنتواصل معك على رقمك لإكمال المبلغ
        قبل تجهيز الطلب.
      </p>
      <ButtonLink href="/shop" variant="outline" className="mt-10">
        متابعة التسوق
      </ButtonLink>
    </div>
  );
}

function Expired({ order }: { order: PublicOrder }) {
  const renew = useRenewOrder(order.id);
  return (
    <div className="flex flex-col items-start">
      <Clock className="size-14 text-ink-400" strokeWidth={1.2} />
      <h2 className="mt-6 font-display text-4xl">انتهت مهلة الدفع</h2>
      <p className="mt-4 max-w-lg leading-loose text-ink-300">
        لم تصلنا دفعة خلال المهلة. افتح مهلة جديدة ثم حوّل المبلغ نفسه مع رقم الطلب نفسه في الملاحظة.
      </p>
      <Button
        className="mt-8"
        loading={renew.isPending}
        onClick={() => renew.mutate(undefined, { onError: (err) => toast.error(errorMessage(err)) })}
      >
        افتح مهلة جديدة
      </Button>
      <ForgotNote order={order} title="حوّلت المبلغ قبل انتهاء المهلة؟" />
    </div>
  );
}

function Cancelled() {
  return (
    <div className="flex flex-col items-start">
      <XCircle className="size-14 text-ink-400" strokeWidth={1.2} />
      <h2 className="mt-6 font-display text-4xl">أُلغي طلب الدفع</h2>
      <p className="mt-4 max-w-lg leading-loose text-ink-300">
        لم يعد هذا الطلب ينتظر دفعة. يمكنك إنشاء طلب جديد من السلة، أو الطلب برسالة عبر واتساب أو تيليغرام.
      </p>
      <ButtonLink href="/checkout" className="mt-10">
        العودة إلى السلة
      </ButtonLink>
    </div>
  );
}

/* ───────────── Pieces ───────────── */

function Step({ index, title, children }: { index: number; title: string; children?: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[2rem_1fr] gap-3 sm:grid-cols-[2.5rem_1fr] sm:gap-4">
      <span className="font-display text-4xl leading-none text-gold-300">{STEP_NUMERALS[index]}</span>
      <div className="min-w-0 pt-1">
        <h3 className="font-display text-xl text-ink-100">{title}</h3>
        {children}
      </div>
    </li>
  );
}

function CopyButton({ text, label }: { text: string; label: string }) {
  return (
    <Button variant="outline" size="sm" className="shrink-0" onClick={() => copy(text, label)} aria-label={`نسخ ${label}`}>
      <Copy className="size-4" />
      نسخ
    </Button>
  );
}

function ForgotNote({ order, title = "حوّلت دون كتابة الملاحظة؟" }: { order: PublicOrder; title?: string }) {
  const verify = useVerifyOrderPayment(order.id);
  const [transactionId, setTransactionId] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = transactionId.replace(/\D/g, "");
    if (value.length < 3) {
      toast.error("أدخل رقم العملية كما يظهر في تطبيق شام كاش");
      return;
    }
    verify.mutate(value, { onError: (err) => toast.error(errorMessage(err)) });
  };

  return (
    <details className="group mt-8 w-full border-t hairline pt-6">
      <summary className="cursor-pointer list-none text-sm text-ink-100 underline decoration-gold-400 underline-offset-4 hover:text-ink-300">
        {title}
      </summary>
      <form onSubmit={submit} className="mt-5 max-w-md">
        <p className="mb-4 text-sm leading-relaxed text-ink-400">
          أدخل رقم العملية من تفاصيل التحويل في تطبيق شام كاش، وسنطابقه مع طلبك.
        </p>
        <div className="flex gap-3">
          <Input
            value={transactionId}
            onChange={(e) => setTransactionId(e.target.value)}
            inputMode="numeric"
            dir="ltr"
            className="text-right"
            placeholder="مثال: 8312431"
            aria-label="رقم العملية"
          />
          <Button type="submit" variant="outline" loading={verify.isPending}>
            تحقّق
          </Button>
        </div>
        {order.verificationStatus === "pending" && (
          <p className="mt-3 flex items-center gap-2 text-sm text-ink-300">
            <Spinner className="size-4" /> نتحقق من رقم العملية…
          </p>
        )}
        {order.verificationStatus === "not_found" && (
          <p className="mt-3 text-sm text-danger">
            لم نجد تحويلاً بهذا الرقم إلى حسابنا. تأكد من الرقم، أو راسلنا وسنراجعه معك.
          </p>
        )}
      </form>
    </details>
  );
}

function TestModeBanner({ id }: { id: string }) {
  const simulate = useSimulatePayment(id);
  return (
    <div className="mb-8 flex flex-col gap-4 border border-dashed border-gold-300/50 p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm leading-relaxed text-ink-300">
        وضع تجريبي: لم يُضبط مفتاح شام كاش بعد، فلا تحوّل أموالاً حقيقية إلى هذا الحساب.
      </p>
      <Button
        size="sm"
        variant="outline"
        loading={simulate.isPending}
        onClick={() => simulate.mutate(undefined, { onError: (err) => toast.error(errorMessage(err)) })}
      >
        محاكاة دفع ناجح
      </Button>
    </div>
  );
}

function Summary({ order }: { order: PublicOrder }) {
  const { data: settings } = useSettings();
  return (
    <aside className="surface-dark h-fit p-6 md:p-8 lg:sticky lg:top-28">
      <h2 className="mb-6 font-display text-2xl">ملخص الطلب</h2>
      <ul className="divide-y divide-ink-100/[0.05]">
        {order.items.map((item) => (
          <li key={item.name} className="flex gap-4 py-4">
            <ProductImage src={item.image ?? undefined} alt={item.name} className="h-16 w-12 shrink-0" />
            <div className="flex min-w-0 flex-1 items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-display">{item.name}</p>
                <p className="text-xs text-ink-400">
                  {item.size ? `${item.size}، ` : ""}الكمية {item.quantity}
                </p>
              </div>
              <span className="font-latin text-ink-100" dir="ltr">
                {formatPrice(item.price * item.quantity, settings)}
              </span>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-4 space-y-3 border-t hairline pt-5 text-sm">
        <div className="flex justify-between text-ink-300">
          <span>المجموع</span>
          <span className="font-latin" dir="ltr">
            {formatPrice(order.subtotal, settings)}
          </span>
        </div>
        <div className="flex items-baseline justify-between pt-1">
          <span className="text-base">بالليرة السورية</span>
          <Amount value={order.amount} className="font-display text-2xl text-ink-100" />
        </div>
      </div>
    </aside>
  );
}
