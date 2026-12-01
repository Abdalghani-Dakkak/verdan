export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  productCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  size: string | null;
  stock: number;
  images: string[];
  isPublished: boolean;
  isFeatured: boolean;
  sortOrder: number;
  categoryId: string | null;
  category: Category | null;
  videos?: Video[];
  createdAt: string;
  updatedAt: string;
}

export interface Video {
  id: string;
  title: string;
  description: string | null;
  videoUrl: string;
  posterUrl: string | null;
  productId: string | null;
  product: Product | null;
  isShowcase: boolean;
  isPublished: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface StoreSettings {
  id: number;
  storeName: string;
  tagline: string | null;
  whatsappNumber: string | null;
  telegramUsername: string | null;
  whatsappEnabled: boolean;
  telegramEnabled: boolean;
  orderGreeting: string;
  announcement: string | null;
  announcementEnabled: boolean;
  shamcashEnabled: boolean;
  currencySymbol: string;
  secondaryCurrencySymbol: string | null;
  exchangeRate: number | null;
  instagramUrl: string | null;
  facebookUrl: string | null;
  tiktokUrl: string | null;
  updatedAt: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  pageCount: number;
}

export interface Admin {
  id: string;
  name: string;
  email: string;
}

export interface DashboardStats {
  products: { total: number; published: number; featured: number; outOfStock: number };
  videos: { total: number; published: number; showcase: number };
  categories: { total: number };
  latestProducts: Product[];
  latestVideos: Video[];
}

export type ProductSort = "newest" | "oldest" | "price-asc" | "price-desc" | "featured" | "name";

export interface ProductsQuery {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  featured?: boolean;
  sort?: ProductSort;
  status?: "published" | "draft";
  ids?: string;
}

export interface VideosQuery {
  page?: number;
  limit?: number;
  search?: string;
  productId?: string;
  showcase?: boolean;
  published?: boolean;
}

export type ProductInput = Pick<
  Product,
  | "name"
  | "shortDescription"
  | "description"
  | "price"
  | "compareAtPrice"
  | "size"
  | "stock"
  | "images"
  | "isPublished"
  | "isFeatured"
  | "sortOrder"
  | "categoryId"
> & { slug?: string };

export type VideoInput = Pick<
  Video,
  "title" | "description" | "videoUrl" | "posterUrl" | "productId" | "isShowcase" | "isPublished" | "sortOrder"
>;

/* ───────────── Orders (ShamCash) ───────────── */
export type PaymentStatus = "pending" | "paid" | "partial" | "expired" | "cancelled";
export type FulfillmentStatus = "new" | "processing" | "shipped" | "delivered" | "cancelled";

export interface ShamCashAvailability {
  available: boolean;
  reason: "disabled" | "no_token" | "no_exchange_rate" | null;
  testMode: boolean;
}

export interface ShamCashAdminStatus {
  mode: "live" | "test" | "off";
  enabled: boolean;
  exchangeRate: number | null;
  webhookConfigured: boolean;
}

export interface OrderLine {
  productId?: string;
  name: string;
  size: string | null;
  image: string | null;
  price: number;
  quantity: number;
}

/** What the customer's payment page receives. */
export interface PublicOrder {
  id: string;
  code: string;
  paymentStatus: PaymentStatus;
  amount: number;
  currency: string;
  amountPaid: number;
  amountRemaining: number;
  receiverAddress: string | null;
  receiverName: string | null;
  paymentNote: string;
  expiresAt: string | null;
  paidAt: string | null;
  verificationStatus: "pending" | "verified" | "not_found" | null;
  subtotal: number;
  subtotalCurrency: string;
  items: OrderLine[];
  customerName: string;
  isTest: boolean;
  createdAt: string;
}

export interface Order {
  id: string;
  code: string;
  items: OrderLine[];
  customer: { name: string; phone: string; city: string; address: string; notes?: string };
  subtotal: number;
  subtotalCurrency: string;
  exchangeRate: number;
  amount: number;
  currency: string;
  amountPaid: number;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  fulfillmentStatus: FulfillmentStatus;
  invoiceId: string | null;
  receiverAddress: string | null;
  receiverName: string | null;
  expiresAt: string | null;
  paidAt: string | null;
  transactionId: string | null;
  paymentResult: string | null;
  requiresReview: boolean;
  verificationStatus: string | null;
  isTest: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OrdersQuery {
  search?: string;
  paymentStatus?: PaymentStatus;
  fulfillmentStatus?: FulfillmentStatus;
  page?: number;
  limit?: number;
}
