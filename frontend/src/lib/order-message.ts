import { formatPrice, formatSecondary } from "./format";
import type { StoreSettings } from "./types";

export interface OrderLine {
  name: string;
  quantity: number;
  price: number;
  size?: string | null;
}

export interface CustomerInfo {
  name: string;
  phone: string;
  city: string;
  address: string;
  notes?: string;
}

/**
 * Builds the order text sent through WhatsApp / Telegram.
 *
 * مرحباً، أود تقديم الطلب التالي:
 *
 * المنتج: سدر
 * الكمية: 2
 * ...
 */
export function buildOrderMessage(
  lines: OrderLine[],
  customer: CustomerInfo,
  settings: StoreSettings,
): string {
  const total = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const secondaryTotal = formatSecondary(total, settings);
  const divider = "──────────";

  const items = lines.map((line) =>
    [
      `المنتج: ${line.name}`,
      line.size ? `الحجم: ${line.size}` : null,
      `الكمية: ${line.quantity}`,
      `السعر: ${formatPrice(line.price * line.quantity, settings)}`,
    ]
      .filter(Boolean)
      .join("\n"),
  );

  return [
    settings.orderGreeting,
    "",
    items.join(`\n${divider}\n`),
    divider,
    `المجموع: ${formatPrice(total, settings)}${secondaryTotal ? ` (≈ ${secondaryTotal})` : ""}`,
    "",
    "معلومات التوصيل:",
    `الاسم: ${customer.name}`,
    `الهاتف: ${customer.phone}`,
    `المدينة: ${customer.city}`,
    `العنوان: ${customer.address}`,
    customer.notes?.trim() ? `ملاحظات: ${customer.notes.trim()}` : null,
  ]
    .filter((part) => part !== null)
    .join("\n");
}

export function whatsappLink(number: string, message: string): string {
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}

export function telegramLink(username: string, message: string): string {
  return `https://t.me/${username.replace(/^@/, "")}?text=${encodeURIComponent(message)}`;
}

export function whatsappChat(number: string, text?: string): string {
  return `https://wa.me/${number.replace(/\D/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function telegramChat(username: string): string {
  return `https://t.me/${username.replace(/^@/, "")}`;
}
