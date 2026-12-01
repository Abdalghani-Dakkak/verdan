"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type {
  Admin,
  Category,
  DashboardStats,
  FulfillmentStatus,
  Order,
  OrdersQuery,
  PublicOrder,
  ShamCashAdminStatus,
  ShamCashAvailability,
  Paginated,
  Product,
  ProductInput,
  ProductsQuery,
  StoreSettings,
  Video,
  VideoInput,
  VideosQuery,
} from "./types";

/* ───────────── Query keys ───────────── */
export const qk = {
  settings: ["settings"] as const,
  categories: ["categories"] as const,
  products: (q: ProductsQuery) => ["products", q] as const,
  product: (slug: string) => ["product", slug] as const,
  videos: (q: VideosQuery) => ["videos", q] as const,
  admin: {
    me: ["admin", "me"] as const,
    stats: ["admin", "stats"] as const,
    categories: ["admin", "categories"] as const,
    products: (q: ProductsQuery) => ["admin", "products", q] as const,
    product: (id: string) => ["admin", "product", id] as const,
    videos: (q: VideosQuery) => ["admin", "videos", q] as const,
    video: (id: string) => ["admin", "video", id] as const,
    orders: (q: OrdersQuery) => ["admin", "orders", q] as const,
    order: (id: string) => ["admin", "order", id] as const,
    orderCounts: ["admin", "orders", "counts"] as const,
    shamcash: ["admin", "shamcash"] as const,
  },
  shamcash: ["shamcash"] as const,
  order: (id: string) => ["order", id] as const,
};

const clean = <T extends object>(params: T) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== "" && v !== null));

/* ───────────── Storefront ───────────── */
export function useSettings() {
  return useQuery({
    queryKey: qk.settings,
    queryFn: async () => (await api.get<StoreSettings>("/settings")).data,
    staleTime: 5 * 60_000,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: qk.categories,
    queryFn: async () => (await api.get<Category[]>("/categories")).data,
    staleTime: 5 * 60_000,
  });
}

export function useProducts(query: ProductsQuery, enabled = true) {
  return useQuery({
    queryKey: qk.products(query),
    queryFn: async () =>
      (await api.get<Paginated<Product>>("/products", { params: clean(query) })).data,
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useProduct(slug: string) {
  return useQuery({
    queryKey: qk.product(slug),
    queryFn: async () => (await api.get<Product>(`/products/${encodeURIComponent(slug)}`)).data,
    retry: (count, error: unknown) =>
      (error as { response?: { status?: number } })?.response?.status !== 404 && count < 2,
  });
}

export function useVideos(query: VideosQuery) {
  return useQuery({
    queryKey: qk.videos(query),
    queryFn: async () => (await api.get<Paginated<Video>>("/videos", { params: clean(query) })).data,
  });
}

/* ───────────── Dashboard ───────────── */
export function useMe(enabled: boolean) {
  return useQuery({
    queryKey: qk.admin.me,
    queryFn: async () => (await api.get<Admin>("/auth/me")).data,
    enabled,
    retry: false,
    staleTime: 10 * 60_000,
  });
}

export function useStats() {
  return useQuery({
    queryKey: qk.admin.stats,
    queryFn: async () => (await api.get<DashboardStats>("/admin/stats")).data,
  });
}

export function useAdminCategories() {
  return useQuery({
    queryKey: qk.admin.categories,
    queryFn: async () => (await api.get<Category[]>("/admin/categories")).data,
  });
}

export function useAdminProducts(query: ProductsQuery) {
  return useQuery({
    queryKey: qk.admin.products(query),
    queryFn: async () =>
      (await api.get<Paginated<Product>>("/admin/products", { params: clean(query) })).data,
    placeholderData: keepPreviousData,
  });
}

export function useAdminProduct(id?: string) {
  return useQuery({
    queryKey: qk.admin.product(id ?? ""),
    queryFn: async () => (await api.get<Product>(`/admin/products/${id}`)).data,
    enabled: !!id,
  });
}

export function useAdminVideos(query: VideosQuery) {
  return useQuery({
    queryKey: qk.admin.videos(query),
    queryFn: async () => (await api.get<Paginated<Video>>("/admin/videos", { params: clean(query) })).data,
    placeholderData: keepPreviousData,
  });
}

export function useAdminVideo(id?: string) {
  return useQuery({
    queryKey: qk.admin.video(id ?? ""),
    queryFn: async () => (await api.get<Video>(`/admin/videos/${id}`)).data,
    enabled: !!id,
  });
}

/** Invalidates everything that may show the changed data (dashboard + storefront). */
function useInvalidateCatalog() {
  const client = useQueryClient();
  return () =>
    Promise.all([
      client.invalidateQueries({ queryKey: ["admin"] }),
      client.invalidateQueries({ queryKey: ["products"] }),
      client.invalidateQueries({ queryKey: ["product"] }),
      client.invalidateQueries({ queryKey: ["videos"] }),
      client.invalidateQueries({ queryKey: qk.categories }),
    ]);
}

export function useSaveProduct() {
  const invalidate = useInvalidateCatalog();
  return useMutation({
    mutationFn: async ({ id, data }: { id?: string; data: Partial<ProductInput> }) =>
      id
        ? (await api.patch<Product>(`/admin/products/${id}`, data)).data
        : (await api.post<Product>("/admin/products", data)).data,
    onSuccess: invalidate,
  });
}

export function useDeleteProduct() {
  const invalidate = useInvalidateCatalog();
  return useMutation({
    mutationFn: async (id: string) => (await api.delete(`/admin/products/${id}`)).data,
    onSuccess: invalidate,
  });
}

export function useSaveVideo() {
  const invalidate = useInvalidateCatalog();
  return useMutation({
    mutationFn: async ({ id, data }: { id?: string; data: Partial<VideoInput> }) =>
      id
        ? (await api.patch<Video>(`/admin/videos/${id}`, data)).data
        : (await api.post<Video>("/admin/videos", data)).data,
    onSuccess: invalidate,
  });
}

export function useDeleteVideo() {
  const invalidate = useInvalidateCatalog();
  return useMutation({
    mutationFn: async (id: string) => (await api.delete(`/admin/videos/${id}`)).data,
    onSuccess: invalidate,
  });
}

export function useSaveCategory() {
  const invalidate = useInvalidateCatalog();
  return useMutation({
    mutationFn: async ({ id, data }: { id?: string; data: Partial<Category> }) =>
      id
        ? (await api.patch<Category>(`/admin/categories/${id}`, data)).data
        : (await api.post<Category>("/admin/categories", data)).data,
    onSuccess: invalidate,
  });
}

export function useDeleteCategory() {
  const invalidate = useInvalidateCatalog();
  return useMutation({
    mutationFn: async (id: string) => (await api.delete(`/admin/categories/${id}`)).data,
    onSuccess: invalidate,
  });
}

export function useSaveSettings() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<StoreSettings>) =>
      (await api.put<StoreSettings>("/admin/settings", data)).data,
    onSuccess: (settings) => {
      client.setQueryData(qk.settings, settings);
      return Promise.all([
        client.invalidateQueries({ queryKey: qk.shamcash }),
        client.invalidateQueries({ queryKey: qk.admin.shamcash }),
      ]);
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (data: { currentPassword: string; newPassword: string }) =>
      (await api.patch("/auth/password", data)).data,
  });
}

/** Uploads a file with progress reporting. Returns the stored path (/uploads/...). */
export async function uploadFile(
  file: File,
  kind: "image" | "video",
  onProgress?: (percent: number) => void,
): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const { data } = await api.post<{ url: string }>(`/admin/uploads/${kind}`, form, {
    timeout: kind === "video" ? 30 * 60_000 : 120_000,
    onUploadProgress: (event) => {
      if (event.total) onProgress?.(Math.round((event.loaded / event.total) * 100));
    },
  });
  return data.url;
}

/* ───────────── ShamCash orders (storefront) ───────────── */
export function useShamCashAvailability() {
  return useQuery({
    queryKey: qk.shamcash,
    queryFn: async () => (await api.get<ShamCashAvailability>("/payments/shamcash")).data,
    staleTime: 60_000,
  });
}

export function useCreateShamCashOrder() {
  return useMutation({
    mutationFn: async (input: {
      items: { productId: string; quantity: number }[];
      customer: { name: string; phone: string; city: string; address: string; notes?: string };
    }) => (await api.post<PublicOrder>("/orders/shamcash", input)).data,
  });
}

/** Polls every 5 s while the order is waiting for a transfer or a transaction check. */
export function usePublicOrder(id: string) {
  return useQuery({
    queryKey: qk.order(id),
    queryFn: async () => (await api.get<PublicOrder>(`/orders/${id}`)).data,
    refetchInterval: (query) => {
      const order = query.state.data;
      return order && (order.paymentStatus === "pending" || order.verificationStatus === "pending") ? 5_000 : false;
    },
    refetchIntervalInBackground: false,
    retry: (count, error: unknown) =>
      (error as { response?: { status?: number } })?.response?.status !== 404 && count < 2,
  });
}

function useOrderAction<TVars>(id: string, request: (vars: TVars) => Promise<PublicOrder>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: request,
    onSuccess: (order) => client.setQueryData(qk.order(id), order),
  });
}

export function useRenewOrder(id: string) {
  return useOrderAction<void>(id, async () => (await api.post<PublicOrder>(`/orders/${id}/renew`)).data);
}

export function useVerifyOrderPayment(id: string) {
  return useOrderAction<string>(
    id,
    async (transactionId) => (await api.post<PublicOrder>(`/orders/${id}/verify`, { transactionId })).data,
  );
}

export function useSimulatePayment(id: string) {
  return useOrderAction<void>(id, async () => (await api.post<PublicOrder>(`/orders/${id}/simulate-payment`)).data);
}

/* ───────────── Orders (dashboard) ───────────── */
export function useAdminOrders(query: OrdersQuery) {
  return useQuery({
    queryKey: qk.admin.orders(query),
    queryFn: async () => (await api.get<Paginated<Order>>("/admin/orders", { params: clean(query) })).data,
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  });
}

export function useAdminOrder(id?: string) {
  return useQuery({
    queryKey: qk.admin.order(id ?? ""),
    queryFn: async () => (await api.get<Order>(`/admin/orders/${id}`)).data,
    enabled: !!id,
  });
}

export function useOrderCounts() {
  return useQuery({
    queryKey: qk.admin.orderCounts,
    queryFn: async () => (await api.get<Partial<Record<string, number>>>("/admin/orders/counts")).data,
    refetchInterval: 30_000,
  });
}

export function useUpdateOrder() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, fulfillmentStatus }: { id: string; fulfillmentStatus: FulfillmentStatus }) =>
      (await api.patch<Order>(`/admin/orders/${id}`, { fulfillmentStatus })).data,
    onSuccess: () => client.invalidateQueries({ queryKey: ["admin", "orders"] }),
  });
}

export function useRefreshOrder() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await api.post<Order>(`/admin/orders/${id}/refresh`)).data,
    onSuccess: () => client.invalidateQueries({ queryKey: ["admin", "orders"] }),
  });
}

export function useShamCashStatus() {
  return useQuery({
    queryKey: qk.admin.shamcash,
    queryFn: async () => (await api.get<ShamCashAdminStatus>("/admin/payments/shamcash")).data,
  });
}
