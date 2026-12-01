"use client";

import { RefreshCw, Search, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { EmptyState, PageHeader } from "@/components/dashboard/ui";
import { ProductImage } from "@/components/store/primitives";
import { Badge, Button, Modal, Select, Skeleton } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format";
import { useDebounced } from "@/lib/hooks";
import { useAdminOrders, useRefreshOrder, useSettings, useUpdateOrder } from "@/lib/queries";
import type { FulfillmentStatus, Order, PaymentStatus } from "@/lib/types";

const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const dateTime = new Intl.DateTimeFormat("ar", { dateStyle: "medium", timeStyle: "short" });

const PAYMENT_LABELS: Record<PaymentStatus, { label: string; tone: "gold" | "muted" | "success" | "danger" }> = {
  pending: { label: "بانتظار الدفع", tone: "gold" },
  paid: { label: "مدفوع", tone: "success" },
  partial: { label: "مدفوع جزئياً", tone: "danger" },
  expired: { label: "انتهت المهلة", tone: "muted" },
  cancelled: { label: "ملغى", tone: "muted" },
};

const FULFILLMENT_LABELS: Record<FulfillmentStatus, string> = {
  new: "جديد",
  processing: "قيد التجهيز",
  shipped: "تم الشحن",
  delivered: "تم التسليم",
  cancelled: "ملغى",
};

function Syp({ value }: { value: number }) {
  return (
    <span>
      <span className="font-latin" dir="ltr">{whole.format(value)}</span> ل.س
    </span>
  );
}

export default function OrdersAdminPage() {
  const [search, setSearch] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | "">("");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const debounced = useDebounced(search.trim());

  const { data, isLoading, isFetching } = useAdminOrders({
    search: debounced || undefined,
    paymentStatus: paymentStatus || undefined,
    page,
    limit: 20,
  });
  const update = useUpdateOrder();
  const open = data?.items.find((o) => o.id === openId) ?? null;

  const setFulfillment = (order: Order, fulfillmentStatus: FulfillmentStatus) =>
    update.mutate(
      { id: order.id, fulfillmentStatus },
      {
        onSuccess: () => toast.success(`الطلب ${order.code}: ${FULFILLMENT_LABELS[fulfillmentStatus]}`),
        onError: (err) => toast.error(errorMessage(err)),
      },
    );

  const filtersActive = !!(debounced || paymentStatus);

  return (
    <>
      <PageHeader
        title="الطلبات"
        description={data ? `طلبات شام كاش: ${data.total}` : "الطلبات التي تُدفع عبر شام كاش"}
      />

      <div className="mb-6 flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 start-4 size-4 -translate-y-1/2 text-ink-500" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="ابحث برقم الطلب أو اسم الزبون أو هاتفه…"
            className="h-12 w-full rounded-xl border border-ink-100/[0.07] bg-ink-900 ps-11 pe-4 placeholder:text-ink-500 focus:border-gold-400/60 focus:outline-none"
          />
        </div>
        <Select
          value={paymentStatus}
          onChange={(e) => {
            setPaymentStatus(e.target.value as PaymentStatus | "");
            setPage(1);
          }}
          className="md:w-48 bg-ink-900"
        >
          <option value="">كل حالات الدفع</option>
          {(Object.keys(PAYMENT_LABELS) as PaymentStatus[]).map((s) => (
            <option key={s} value={s}>
              {PAYMENT_LABELS[s].label}
            </option>
          ))}
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : !data?.items.length ? (
        <EmptyState
          Icon={ShoppingBag}
          title={filtersActive ? "لا توجد نتائج" : "لا توجد طلبات بعد"}
          description={
            filtersActive
              ? "جرّب تغيير البحث أو حالة الدفع."
              : "تظهر هنا الطلبات التي يدفعها الزبائن عبر شام كاش. طلبات واتساب وتيليغرام تصلك كرسائل."
          }
        />
      ) : (
        <div className={cn("overflow-hidden rounded-3xl border hairline bg-ink-900 transition-opacity", isFetching && "opacity-70")}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b hairline text-xs text-ink-500">
                  <th className="px-5 py-4 text-start font-medium">الطلب</th>
                  <th className="px-4 py-4 text-start font-medium">الزبون</th>
                  <th className="px-4 py-4 text-start font-medium">المبلغ</th>
                  <th className="px-4 py-4 text-start font-medium">الدفع</th>
                  <th className="px-5 py-4 text-start font-medium">التجهيز</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100/[0.04]">
                {data.items.map((o) => (
                  <tr key={o.id} className="transition-colors hover:bg-ink-100/[0.02]">
                    <td className="px-5 py-3">
                      <button type="button" onClick={() => setOpenId(o.id)} className="text-start hover:text-gold-200">
                        <span className="font-latin text-base" dir="ltr">{o.code}</span>
                        <span className="block text-xs text-ink-500">{dateTime.format(new Date(o.createdAt))}</span>
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <p>{o.customer.name}</p>
                      <p className="font-latin text-xs text-ink-500" dir="ltr">{o.customer.phone}</p>
                    </td>
                    <td className="px-4 py-3 text-ink-100">
                      <Syp value={o.amount} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge tone={PAYMENT_LABELS[o.paymentStatus].tone}>{PAYMENT_LABELS[o.paymentStatus].label}</Badge>
                        {o.isTest && <Badge tone="muted">تجريبي</Badge>}
                        {o.requiresReview && <Badge tone="danger">يحتاج مراجعة</Badge>}
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <Select
                        value={o.fulfillmentStatus}
                        onChange={(e) => setFulfillment(o, e.target.value as FulfillmentStatus)}
                        className="h-10 w-40 bg-ink-850 text-sm"
                        aria-label={`حالة تجهيز الطلب ${o.code}`}
                      >
                        {(Object.keys(FULFILLMENT_LABELS) as FulfillmentStatus[]).map((s) => (
                          <option key={s} value={s}>
                            {FULFILLMENT_LABELS[s]}
                          </option>
                        ))}
                      </Select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.pageCount > 1 && (
            <div className="flex items-center justify-between border-t hairline px-5 py-4 text-sm">
              <span className="text-ink-500">صفحة {data.page} من {data.pageCount}</span>
              <div className="flex gap-2">
                <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border hairline px-4 py-2 disabled:opacity-30 hover:text-gold-200">السابق</button>
                <button disabled={page >= data.pageCount} onClick={() => setPage((p) => p + 1)} className="rounded-lg border hairline px-4 py-2 disabled:opacity-30 hover:text-gold-200">التالي</button>
              </div>
            </div>
          )}
        </div>
      )}

      <Modal open={!!open} onClose={() => setOpenId(null)} title={open ? `الطلب ${open.code}` : ""} className="max-w-2xl">
        {open && <OrderDetails order={open} />}
      </Modal>
    </>
  );
}

function OrderDetails({ order }: { order: Order }) {
  const { data: settings } = useSettings();
  const refresh = useRefreshOrder();
  return (
    <div className="space-y-6 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={PAYMENT_LABELS[order.paymentStatus].tone}>{PAYMENT_LABELS[order.paymentStatus].label}</Badge>
        <Badge tone="muted">{FULFILLMENT_LABELS[order.fulfillmentStatus]}</Badge>
        {order.isTest && <Badge tone="muted">طلب تجريبي (دفع محاكى)</Badge>}
        {order.requiresReview && <Badge tone="danger">علّمته شام كاش للمراجعة</Badge>}
      </div>

      <section className="grid gap-4 sm:grid-cols-2">
        <div>
          <h3 className="mb-2 text-xs text-ink-500">الزبون</h3>
          <p className="text-ink-100">{order.customer.name}</p>
          <p className="font-latin" dir="ltr">{order.customer.phone}</p>
          <p className="mt-1 text-ink-300">
            {order.customer.city}، {order.customer.address}
          </p>
          {order.customer.notes && <p className="mt-2 text-ink-400">ملاحظات: {order.customer.notes}</p>}
        </div>
        <div>
          <h3 className="mb-2 text-xs text-ink-500">الدفع</h3>
          <p>
            المطلوب <Syp value={order.amount} />
          </p>
          <p>
            المستلَم <Syp value={order.amountPaid} />
          </p>
          {order.transactionId && (
            <p>
              رقم العملية <span className="font-latin" dir="ltr">{order.transactionId}</span>
            </p>
          )}
          {order.paidAt && <p className="text-ink-400">{dateTime.format(new Date(order.paidAt))}</p>}
          <p className="mt-1 text-xs text-ink-500">
            سعر الصرف المعتمد <span className="font-latin" dir="ltr">{whole.format(order.exchangeRate)}</span>
          </p>
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-xs text-ink-500">المنتجات</h3>
        <ul className="divide-y divide-ink-100/[0.05] rounded-2xl border hairline">
          {order.items.map((item) => (
            <li key={item.name} className="flex items-center gap-3 p-3">
              <ProductImage src={item.image ?? undefined} alt={item.name} className="size-12 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-ink-100">{item.name}</p>
                <p className="text-xs text-ink-500">
                  {item.size ? `${item.size}، ` : ""}الكمية {item.quantity}
                </p>
              </div>
              <span className="font-latin" dir="ltr">{formatPrice(item.price * item.quantity, settings)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 flex justify-between text-ink-300">
          <span>المجموع</span>
          <span className="font-latin" dir="ltr">{formatPrice(order.subtotal, settings)}</span>
        </p>
      </section>

      {order.paymentStatus === "pending" && !order.isTest && (
        <Button
          variant="outline"
          loading={refresh.isPending}
          onClick={() =>
            refresh.mutate(order.id, {
              onSuccess: (o) => toast.success(`حالة الدفع: ${PAYMENT_LABELS[o.paymentStatus].label}`),
              onError: (err) => toast.error(errorMessage(err)),
            })
          }
        >
          <RefreshCw className="size-4" /> تحقّق من شام كاش الآن
        </Button>
      )}
    </div>
  );
}
