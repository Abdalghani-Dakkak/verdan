import type { StoreSettings } from "./types";

const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

type CurrencySettings = Pick<StoreSettings, "currencySymbol" | "secondaryCurrencySymbol" | "exchangeRate">;

export function formatPrice(value: number, settings?: CurrencySettings | null): string {
  const symbol = settings?.currencySymbol ?? "$";
  return `${symbol}${number.format(value)}`;
}

/** Price in the secondary currency (e.g. ل.س), or null when not configured. */
export function formatSecondary(value: number, settings?: CurrencySettings | null): string | null {
  if (!settings?.secondaryCurrencySymbol || !settings.exchangeRate) return null;
  return `${whole.format(Math.round(value * settings.exchangeRate))} ${settings.secondaryCurrencySymbol}`;
}

export function discountPercent(price: number, compareAt?: number | null): number | null {
  if (!compareAt || compareAt <= price) return null;
  return Math.round(((compareAt - price) / compareAt) * 100);
}

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat("ar", { dateStyle: "medium" }).format(new Date(value));
}

export function pad2(n: number): string {
  return n.toString().padStart(2, "0");
}
