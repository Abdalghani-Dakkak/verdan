import axios, { AxiosError } from "axios";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/$/, "");

const TOKEN_KEY = "noir-admin-token";

export const tokenStore = {
  get(): string | null {
    if (typeof window === "undefined") return null;
    try {
      return window.localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token: string) {
    try {
      window.localStorage.setItem(TOKEN_KEY, token);
    } catch {}
  },
  clear() {
    try {
      window.localStorage.removeItem(TOKEN_KEY);
    } catch {}
  },
};

export const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 20_000,
});

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  const url = config.url ?? "";
  if (token && (url.startsWith("/admin") || url.startsWith("/auth/"))) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const url = error.config?.url ?? "";
    if (
      error.response?.status === 401 &&
      typeof window !== "undefined" &&
      (url.startsWith("/admin") || url === "/auth/me") &&
      !window.location.pathname.startsWith("/dashboard/login")
    ) {
      tokenStore.clear();
      const next = encodeURIComponent(window.location.pathname);
      // Outside React (axios interceptor), so a hard redirect is intended.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = `/dashboard/login?next=${next}`;
    }
    return Promise.reject(error);
  },
);

/** Absolute URL for an uploaded file path such as /uploads/images/x.jpg. */
export function mediaUrl(path?: string | null): string | undefined {
  if (!path) return undefined;
  if (/^(https?:)?\/\//.test(path) || path.startsWith("blob:") || path.startsWith("data:")) return path;
  return `${API_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

/** Human readable (Arabic) message from an API error. */
export function errorMessage(error: unknown, fallback = "حدث خطأ غير متوقع، حاول مرة أخرى"): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return "تعذّر الاتصال بالخادم";
    const data = error.response.data as { message?: string | string[] } | undefined;
    const message = data?.message;
    if (Array.isArray(message)) return message[0] ?? fallback;
    if (typeof message === "string") return message;
    if (error.response.status === 413) return "حجم الملف أكبر من المسموح";
  }
  return fallback;
}
