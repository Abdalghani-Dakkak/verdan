"use client";

import { CheckCircle2, Eye, ShoppingBag, Trash2, Wallet } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { TelegramIcon, WhatsAppIcon } from "@/components/brand/icons";
import { PageHero } from "@/components/store/PageHero";
import { ProductImage, QuantityControl } from "@/components/store/primitives";
import { Button, ButtonLink, Field, Input, Modal, Spinner, Textarea } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/cn";
import { useMounted } from "@/lib/hooks";
import { formatPrice, formatSecondary } from "@/lib/format";
import { buildOrderMessage, telegramLink, whatsappLink, type CustomerInfo } from "@/lib/order-message";
import { useCreateShamCashOrder, useProducts, useSettings, useShamCashAvailability } from "@/lib/queries";

const CUSTOMER_KEY = "noir-customer-v1";
const emptyCustomer: CustomerInfo = { name: "", phone: "", city: "", address: "", notes: "" };

type Errors = Partial<Record<keyof CustomerInfo, string>>;

function validate(c: CustomerInfo): Errors {
  const errors: Errors = {};
  if (c.name.trim().length < 2) errors.name = "يرجى إدخال الاسم";
  if (c.phone.replace(/\D/g, "").length < 7) errors.phone = "يرجى إدخال رقم هاتف صحيح";
  if (!c.city.trim()) errors.city = "يرجى إدخال المدينة";
  if (c.address.trim().length < 4) errors.address = "يرجى إدخال العنوان بالتفصيل";
  return errors;
}

export default function CheckoutPage() {
  const cart = useCart();
  const { data: settings, isLoading: settingsLoading } = useSettings();
  const [customer, setCustomer] = useState<CustomerInfo>(emptyCustomer);
  const [errors, setErrors] = useState<Errors>({});
  const [preview, setPreview] = useState(false);
  const [sentVia, setSentVia] = useState<"whatsapp" | "telegram" | null>(null);
  const mounted = useMounted();
  const router = useRouter();
  const { data: shamcash } = useShamCashAvailability();
  const createOrder = useCreateShamCashOrder();

  // Remember the customer's details on this device.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(CUSTOMER_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restore saved form once
      if (saved) setCustomer({ ...emptyCustomer, ...JSON.parse(saved) });
    } catch {}
  }, []);

  // Refresh prices / availability from the server.
  const ids = cart.items.map((i) => i.productId).join(",");
  const fresh = useProducts({ ids, limit: 100 }, cart.hydrated && ids.length > 0);
  const { sync } = cart;
  useEffect(() => {
    if (fresh.data) sync(fresh.data.items);
  }, [fresh.data, sync]);

  const message = useMemo(
    () =>
      settings
        ? buildOrderMessage(
            cart.items.map((i) => ({ name: i.name, quantity: i.quantity, price: i.price, size: i.size })),
            customer,
            settings,
          )
        : "",
    [cart.items, customer, settings],
  );

  const update = (key: keyof CustomerInfo) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setCustomer((c) => ({ ...c, [key]: e.target.value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

  /** Validates the form and remembers it on this device. */
  const checkCustomer = () => {
    const found = validate(customer);
    setErrors(found);
    if (Object.keys(found).length) {
      toast.error("يرجى إكمال بيانات التوصيل");
      document.getElementById(`field-${Object.keys(found)[0]}`)?.focus();
      return false;
    }
    try {
      localStorage.setItem(CUSTOMER_KEY, JSON.stringify(customer));
    } catch {}
    return true;
  };

  const payWithShamCash = async () => {
    if (!checkCustomer()) return;
    try {
      const order = await createOrder.mutateAsync({
        items: cart.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        customer: {
          name: customer.name,
          phone: customer.phone,
          city: customer.city,
          address: customer.address,
          notes: customer.notes || undefined,
        },
      });
      router.push(`/pay/${order.id}`);
    } catch (err) {
      toast.error(errorMessage(err, "تعذّر إنشاء طلب الدفع، حاول مرة أخرى"));
    }
  };

  const send = (channel: "whatsapp" | "telegram") => {
    if (!settings || !checkCustomer()) return;

    const url =
      channel === "whatsapp"
        ? whatsappLink(settings.whatsappNumber!, message)
        : telegramLink(settings.telegramUsername!, message);
    window.open(url, "_blank", "noopener,noreferrer");

    // Telegram may not pre-fill the text on every client, so copy it too.
    navigator.clipboard?.writeText(message).then(
      () => channel === "telegram" && toast.success("تم نسخ نص الطلب — الصقه في المحادثة إن لم يظهر تلقائياً"),
      () => {},
    );
    setSentVia(channel);
  };

  if (!mounted || !cart.hydrated || settingsLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (cart.items.length === 0 && !sentVia) {
    return (
      <>
        <PageHero title="إتمام الطلب" />
        <div className="flex flex-col items-center gap-5 px-5 py-24 text-center">
          <ShoppingBag className="size-12 text-ink-400" strokeWidth={1.2} />
          <p className="font-display text-2xl">سلتك فارغة</p>
          <ButtonLink href="/shop">تصفّح المتجر</ButtonLink>
        </div>
      </>
    );
  }

  const waReady = settings?.whatsappEnabled && settings.whatsappNumber;
  const tgReady = settings?.telegramEnabled && settings.telegramUsername;
  const secondary = formatSecondary(cart.subtotal, settings);
  const shamcashReady = !!shamcash?.available;

  return (
    <>
      <PageHero title="إتمام الطلب" description="أدخل بياناتك واختر طريقة إرسال الطلب." />

      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:px-8 lg:grid-cols-[1fr_26rem]">
        {/* Customer form */}
        <section className="border hairline bg-ink-850 p-6 md:p-10">
          <h2 className="mb-8 font-display text-2xl">معلومات التوصيل</h2>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label="الاسم الكامل" required error={errors.name} htmlFor="field-name">
              <Input id="field-name" value={customer.name} onChange={update("name")} autoComplete="name" placeholder="مثال: أحمد محمد" />
            </Field>
            <Field label="رقم الهاتف" required error={errors.phone} htmlFor="field-phone">
              <Input id="field-phone" value={customer.phone} onChange={update("phone")} autoComplete="tel" inputMode="tel" dir="ltr" className="text-right" placeholder="09xx xxx xxx" />
            </Field>
            <Field label="المدينة / المحافظة" required error={errors.city} htmlFor="field-city">
              <Input id="field-city" value={customer.city} onChange={update("city")} autoComplete="address-level2" placeholder="دمشق" />
            </Field>
            <Field label="العنوان بالتفصيل" required error={errors.address} htmlFor="field-address">
              <Input id="field-address" value={customer.address} onChange={update("address")} autoComplete="street-address" placeholder="المنطقة، الشارع، البناء" />
            </Field>
            <Field label="ملاحظات (اختياري)" className="sm:col-span-2" htmlFor="field-notes">
              <Textarea id="field-notes" value={customer.notes} onChange={update("notes")} placeholder="أي تفاصيل إضافية حول الطلب أو التوصيل" />
            </Field>
          </div>

          <div className="mt-10 border-t hairline pt-8">
            <h3 className="mb-2 font-display text-xl">أرسل الطلب عبر</h3>
            <p className="mb-6 text-sm text-ink-400">ستُفتح المحادثة مع رسالة جاهزة تحتوي تفاصيل طلبك — فقط اضغط إرسال.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <button
                type="button"
                disabled={!waReady}
                onClick={() => send("whatsapp")}
                className="group flex h-16 items-center justify-center gap-3 rounded-2xl bg-[#25D366] font-semibold text-[#06140b] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <WhatsAppIcon className="size-6" />
                اطلب عبر واتساب
              </button>
              <button
                type="button"
                disabled={!tgReady}
                onClick={() => send("telegram")}
                className="group flex h-16 items-center justify-center gap-3 rounded-2xl bg-[#2AABEE] font-semibold text-[#03131c] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <TelegramIcon className="size-6" />
                اطلب عبر تيليغرام
              </button>
            </div>
            {!waReady && !tgReady && !shamcashReady && (
              <p className="mt-4 text-sm text-danger">لم يتم إعداد وسائل الطلب بعد. يرجى المحاولة لاحقاً.</p>
            )}
            <button type="button" onClick={() => setPreview(true)} className="mt-5 inline-flex items-center gap-2 text-sm text-ink-100 underline decoration-gold-400 underline-offset-4 hover:text-ink-300">
              <Eye className="size-4" />
              معاينة رسالة الطلب
            </button>
          </div>

          {shamcashReady && (
            <div className="mt-10 border-t hairline pt-8">
              <h3 className="mb-2 font-display text-xl">أو ادفع الآن عبر شام كاش</h3>
              <p className="mb-6 text-sm leading-relaxed text-ink-400">
                حوّل المبلغ من تطبيق شام كاش، ويتأكد طلبك تلقائياً لحظة وصول الدفعة. لا حاجة لإرسال رسالة.
              </p>
              <Button size="lg" className="w-full sm:w-auto" loading={createOrder.isPending} onClick={payWithShamCash}>
                <Wallet className="size-5" />
                {secondary ? `ادفع ${secondary} عبر شام كاش` : "ادفع عبر شام كاش"}
              </Button>
            </div>
          )}
        </section>

        {/* Summary */}
        <aside className="surface-dark h-fit p-6 md:p-8 lg:sticky lg:top-28">
          <h2 className="mb-6 font-display text-2xl">ملخص الطلب</h2>
          <ul className="divide-y divide-ink-100/[0.05]">
            {cart.items.map((item) => (
              <li key={item.productId} className="flex gap-4 py-4">
                <ProductImage src={item.image} alt={item.name} className="h-20 w-16 shrink-0" />
                <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-display">{item.name}</p>
                      {item.size && <p className="text-xs text-ink-400">{item.size}</p>}
                    </div>
                    <button onClick={() => cart.remove(item.productId)} className="text-ink-500 hover:text-danger" aria-label="حذف">
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between">
                    <QuantityControl size="sm" value={item.quantity} max={item.stock} onChange={(q) => cart.setQuantity(item.productId, q)} />
                    <span className="font-latin font-semibold text-ink-100" dir="ltr">{formatPrice(item.price * item.quantity, settings)}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-3 border-t hairline pt-5 text-sm">
            <div className="flex justify-between text-ink-300">
              <span>عدد القطع</span>
              <span className="font-latin">{cart.count}</span>
            </div>
            <div className="flex justify-between text-ink-300">
              <span>التوصيل</span>
              <span>يُحدد عند التأكيد</span>
            </div>
            <div className="flex items-baseline justify-between pt-2">
              <span className="text-base">المجموع</span>
              <span className="font-latin text-3xl font-semibold text-ink-100" dir="ltr">{formatPrice(cart.subtotal, settings)}</span>
            </div>
            {secondary && <p className="text-left text-xs text-ink-400">≈ {secondary}</p>}
          </div>
        </aside>
      </div>

      <Modal open={preview} onClose={() => setPreview(false)} title="رسالة الطلب" className="max-w-lg">
        <pre className="max-h-[60vh] overflow-y-auto whitespace-pre-wrap rounded-2xl bg-ink-950 p-5 font-sans text-sm leading-loose text-ink-200">{message}</pre>
        <Button
          variant="outline"
          className="mt-5 w-full"
          onClick={() => navigator.clipboard?.writeText(message).then(() => toast.success("تم نسخ الرسالة"))}
        >
          نسخ الرسالة
        </Button>
      </Modal>

      <Modal open={!!sentVia} onClose={() => setSentVia(null)}>
        <div className="flex flex-col items-center text-center">
          <CheckCircle2 className="mb-4 size-14 text-gold-400" strokeWidth={1.2} />
          <h3 className="font-display text-2xl">تم تجهيز طلبك</h3>
          <p className="mt-3 leading-relaxed text-ink-300">
            أكمل الإرسال في {sentVia === "whatsapp" ? "واتساب" : "تيليغرام"}، وسنتواصل معك لتأكيد الطلب وموعد التوصيل.
          </p>
          <div className={cn("mt-8 grid w-full gap-3", cart.items.length && "sm:grid-cols-2")}>
            {cart.items.length > 0 && (
              <Button
                onClick={() => {
                  cart.clear();
                  setSentVia(null);
                }}
              >
                تم الإرسال، أفرغ السلة
              </Button>
            )}
            <Button variant="outline" onClick={() => setSentVia(null)}>
              العودة
            </Button>
          </div>
          <Link href="/shop" className="mt-5 text-sm text-ink-100 underline decoration-gold-400 underline-offset-4 hover:text-ink-300" onClick={() => setSentVia(null)}>
            متابعة التسوق
          </Link>
        </div>
      </Modal>
    </>
  );
}
