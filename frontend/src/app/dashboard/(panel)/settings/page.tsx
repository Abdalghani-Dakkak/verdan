"use client";

import { ExternalLink, Wallet } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { TelegramIcon, WhatsAppIcon } from "@/components/brand/icons";
import { Card, PageHeader } from "@/components/dashboard/ui";
import { Badge, Button, Field, Input, Spinner, Switch, Textarea } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { buildOrderMessage, telegramChat, whatsappChat } from "@/lib/order-message";
import { useChangePassword, useSaveSettings, useSettings, useShamCashStatus } from "@/lib/queries";
import type { StoreSettings } from "@/lib/types";

type Form = {
  storeName: string;
  tagline: string;
  whatsappNumber: string;
  whatsappEnabled: boolean;
  telegramUsername: string;
  telegramEnabled: boolean;
  orderGreeting: string;
  announcement: string;
  announcementEnabled: boolean;
  shamcashEnabled: boolean;
  currencySymbol: string;
  secondaryCurrencySymbol: string;
  exchangeRate: string;
  instagramUrl: string;
  facebookUrl: string;
  tiktokUrl: string;
};

const toForm = (s: StoreSettings): Form => ({
  storeName: s.storeName,
  tagline: s.tagline ?? "",
  whatsappNumber: s.whatsappNumber ?? "",
  whatsappEnabled: s.whatsappEnabled,
  telegramUsername: s.telegramUsername ?? "",
  telegramEnabled: s.telegramEnabled,
  orderGreeting: s.orderGreeting,
  announcement: s.announcement ?? "",
  announcementEnabled: s.announcementEnabled,
  shamcashEnabled: s.shamcashEnabled,
  currencySymbol: s.currencySymbol,
  secondaryCurrencySymbol: s.secondaryCurrencySymbol ?? "",
  exchangeRate: s.exchangeRate != null ? String(s.exchangeRate) : "",
  instagramUrl: s.instagramUrl ?? "",
  facebookUrl: s.facebookUrl ?? "",
  tiktokUrl: s.tiktokUrl ?? "",
});

export default function SettingsPage() {
  const { data: settings, isLoading } = useSettings();
  if (isLoading || !settings) {
    return <div className="flex justify-center py-24"><Spinner /></div>;
  }
  return <SettingsForm key={settings.updatedAt} settings={settings} />;
}

function SettingsForm({ settings }: { settings: StoreSettings }) {
  const [form, setForm] = useState<Form>(() => toForm(settings));
  const save = useSaveSettings();

  const bind = (key: keyof Form) => ({
    value: form[key] as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });
  const toggle = (key: keyof Form) => (v: boolean) => setForm((f) => ({ ...f, [key]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await save.mutateAsync({
        ...form,
        storeName: form.storeName.trim() || "Verdan",
        orderGreeting: form.orderGreeting.trim() || "مرحباً، أود تقديم الطلب التالي:",
        currencySymbol: form.currencySymbol.trim() || "$",
        whatsappNumber: form.whatsappNumber.trim() || null,
        telegramUsername: form.telegramUsername.trim() || null,
        exchangeRate: form.exchangeRate === "" ? null : Number(form.exchangeRate),
      } as unknown as Partial<StoreSettings>);
      toast.success("تم حفظ الإعدادات");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const sample = buildOrderMessage(
    [
      { name: "سدر المدينة", quantity: 2, price: 8, size: "250 غ" },
      { name: "نواة التمر", quantity: 1, price: 7 },
    ],
    { name: "أحمد", phone: "0912345678", city: "دمشق", address: "المزة، شارع الجلاء" },
    { ...settings, orderGreeting: form.orderGreeting, currencySymbol: form.currencySymbol || "$", secondaryCurrencySymbol: form.secondaryCurrencySymbol || null, exchangeRate: Number(form.exchangeRate) || null },
  );

  return (
    <>
      <form onSubmit={submit}>
        <PageHeader
          title="الإعدادات"
          description="وسائل الطلب، الشريط الإعلاني، العملة، والروابط."
          actions={<Button type="submit" loading={save.isPending}>حفظ الإعدادات</Button>}
        />

        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="وسائل الطلب" description="يرسل الزبون طلبه كرسالة جاهزة إلى هذه الحسابات." className="lg:col-span-2">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-4 rounded-2xl border hairline bg-ink-950/40 p-5">
                <div className="flex items-center gap-3 text-[#25D366]">
                  <WhatsAppIcon className="size-6" />
                  <span className="font-display text-lg text-ink-100">واتساب</span>
                </div>
                <Field label="رقم واتساب" hint="بالصيغة الدولية بدون + أو أصفار بادئة، مثال: 963912345678">
                  <Input {...bind("whatsappNumber")} dir="ltr" inputMode="tel" className="text-right" placeholder="963912345678" />
                </Field>
                <Switch checked={form.whatsappEnabled} onChange={toggle("whatsappEnabled")} label="تفعيل الطلب عبر واتساب" />
                {form.whatsappNumber && (
                  <a href={whatsappChat(form.whatsappNumber, "تجربة")} target="_blank" className="inline-flex items-center gap-2 text-sm text-gold-300 hover:text-gold-100">
                    <ExternalLink className="size-4" /> اختبار الرابط
                  </a>
                )}
              </div>
              <div className="space-y-4 rounded-2xl border hairline bg-ink-950/40 p-5">
                <div className="flex items-center gap-3 text-[#2AABEE]">
                  <TelegramIcon className="size-6" />
                  <span className="font-display text-lg text-ink-100">تيليغرام</span>
                </div>
                <Field label="اسم المستخدم في تيليغرام" hint="بدون @">
                  <Input {...bind("telegramUsername")} dir="ltr" className="text-right" placeholder="username" />
                </Field>
                <Switch checked={form.telegramEnabled} onChange={toggle("telegramEnabled")} label="تفعيل الطلب عبر تيليغرام" />
                {form.telegramUsername && (
                  <a href={telegramChat(form.telegramUsername)} target="_blank" className="inline-flex items-center gap-2 text-sm text-gold-300 hover:text-gold-100">
                    <ExternalLink className="size-4" /> اختبار الرابط
                  </a>
                )}
              </div>
            </div>
            <div className="mt-6 grid gap-6 md:grid-cols-2">
              <Field label="افتتاحية رسالة الطلب">
                <Input {...bind("orderGreeting")} />
              </Field>
              <div>
                <p className="mb-2 text-sm font-medium text-ink-200">معاينة الرسالة</p>
                <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-2xl border hairline bg-ink-950 p-4 font-sans text-xs leading-loose text-ink-300">{sample}</pre>
              </div>
            </div>
          </Card>

          <ShamCashCard enabled={form.shamcashEnabled} onToggle={toggle("shamcashEnabled")} exchangeRate={form.exchangeRate} />

          <Card title="هوية المتجر">
            <div className="space-y-5">
              <Field label="اسم المتجر">
                <Input {...bind("storeName")} dir="auto" />
              </Field>
              <Field label="الشعار النصي (Tagline)">
                <Input {...bind("tagline")} />
              </Field>
            </div>
          </Card>

          <Card title="الشريط الإعلاني" description="يظهر متحركاً أعلى جميع صفحات المتجر.">
            <div className="space-y-5">
              <Field label="النص">
                <Textarea {...bind("announcement")} rows={2} />
              </Field>
              <Switch checked={form.announcementEnabled} onChange={toggle("announcementEnabled")} label="إظهار الشريط" />
            </div>
          </Card>

          <Card title="العملة" description="يمكن عرض السعر بعملة ثانية تلقائياً.">
            <div className="grid gap-5 sm:grid-cols-3">
              <Field label="رمز العملة">
                <Input {...bind("currencySymbol")} dir="ltr" className="text-center" />
              </Field>
              <Field label="العملة الثانية">
                <Input {...bind("secondaryCurrencySymbol")} className="text-center" placeholder="ل.س" />
              </Field>
              <Field label="سعر الصرف" hint="1 = ؟">
                <Input {...bind("exchangeRate")} type="number" min={0} step="any" dir="ltr" className="text-right" placeholder="اتركه فارغاً للإخفاء" />
              </Field>
            </div>
          </Card>

          <Card title="روابط التواصل الاجتماعي">
            <div className="space-y-5">
              <Field label="إنستغرام">
                <Input {...bind("instagramUrl")} dir="ltr" placeholder="https://instagram.com/..." />
              </Field>
              <Field label="فيسبوك">
                <Input {...bind("facebookUrl")} dir="ltr" placeholder="https://facebook.com/..." />
              </Field>
              <Field label="تيك توك">
                <Input {...bind("tiktokUrl")} dir="ltr" placeholder="https://tiktok.com/@..." />
              </Field>
            </div>
          </Card>
        </div>
      </form>

      <PasswordCard />
    </>
  );
}

function PasswordCard() {
  const change = useChangePassword();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next.length < 8) return toast.error("كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل");
    if (next !== confirm) return toast.error("كلمتا المرور غير متطابقتين");
    try {
      await change.mutateAsync({ currentPassword: current, newPassword: next });
      toast.success("تم تغيير كلمة المرور");
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <form onSubmit={submit} className="mt-6">
      <Card title="الحساب" description="تغيير كلمة مرور لوحة التحكم.">
        <div className="grid gap-5 md:grid-cols-3">
          <Field label="كلمة المرور الحالية">
            <Input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" dir="ltr" />
          </Field>
          <Field label="كلمة المرور الجديدة">
            <Input type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" dir="ltr" />
          </Field>
          <Field label="تأكيد كلمة المرور">
            <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" dir="ltr" />
          </Field>
        </div>
        <div className="mt-6 flex justify-end">
          <Button type="submit" variant="outline" loading={change.isPending} disabled={!current || !next}>
            تغيير كلمة المرور
          </Button>
        </div>
      </Card>
    </form>
  );
}

/** Online payment: on/off switch plus what the server is set up for. */
function ShamCashCard({
  enabled,
  onToggle,
  exchangeRate,
}: {
  enabled: boolean;
  onToggle: (value: boolean) => void;
  exchangeRate: string;
}) {
  const { data: status } = useShamCashStatus();
  const rateMissing = !(Number(exchangeRate) > 0);
  return (
    <Card
      title="الدفع عبر شام كاش"
      description="يحوّل الزبون المبلغ بالليرة السورية من تطبيق شام كاش، ويُسجَّل الطلب مدفوعاً تلقائياً في صفحة الطلبات."
      className="lg:col-span-2"
    >
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <Switch
            checked={enabled}
            onChange={onToggle}
            label="إظهار «ادفع عبر شام كاش» في صفحة إتمام الطلب"
            description="يظهر الزر فقط عندما يكون الاتصال بشام كاش وسعر الصرف جاهزين."
          />
          {rateMissing && (
            <p className="text-sm text-danger">حدّد سعر الصرف في بطاقة «العملة»: به نحوّل المجموع إلى الليرة السورية.</p>
          )}
        </div>
        <ul className="space-y-3 rounded-2xl border hairline bg-ink-950/40 p-5 text-sm">
          <li className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-ink-200">
              <Wallet className="size-4 text-gold-300" /> الاتصال بشام كاش
            </span>
            {!status ? (
              <Spinner className="size-4" />
            ) : status.mode === "live" ? (
              <Badge tone="success">متصل</Badge>
            ) : status.mode === "test" ? (
              <Badge>وضع تجريبي</Badge>
            ) : (
              <Badge tone="danger">غير مُعدّ</Badge>
            )}
          </li>
          {status?.mode !== "live" && (
            <li className="leading-relaxed text-ink-400">
              {status?.mode === "test"
                ? "الدفعات محاكاة ولا تُحوَّل أموال حقيقية. للتشغيل الفعلي أضف SHAMCASH_API_TOKEN في ملف backend/.env ثم أعد تشغيل الخادم."
                : "أضف SHAMCASH_API_TOKEN في إعدادات الخادم لتفعيل الدفع."}
            </li>
          )}
          <li className="flex items-center justify-between gap-3">
            <span className="text-ink-200">التأكيد الفوري (Webhook)</span>
            {status?.webhookConfigured ? <Badge tone="success">مفعّل</Badge> : <Badge tone="muted">غير مفعّل</Badge>}
          </li>
          {status && !status.webhookConfigured && (
            <li className="leading-relaxed text-ink-400">
              بدونه نتحقق من الدفعة كل بضع ثوانٍ ما دامت صفحة الدفع مفتوحة. فعّله بعد نشر الموقع على نطاق HTTPS.
            </li>
          )}
        </ul>
      </div>
    </Card>
  );
}
