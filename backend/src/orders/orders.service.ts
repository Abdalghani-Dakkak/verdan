import { randomBytes, randomInt } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { paginate } from '../common/utils.js';
import { Product } from '../products/product.entity.js';
import { SettingsService } from '../settings/settings.service.js';
import { ShamCashService } from '../shamcash/shamcash.service.js';
import type { ShamCashInvoice } from '../shamcash/shamcash.service.js';
import { Order } from './order.entity.js';
import type { OrderItem, PaymentStatus } from './order.entity.js';
import type { CreateShamCashOrderDto, OrdersQueryDto, UpdateOrderDto } from './orders.dto.js';

/** How long the customer has to transfer (ShamCash allows 1–60). */
const INVOICE_MINUTES = 30;
/** Minimum gap between two status checks against ShamCash for the same order. */
const REFRESH_INTERVAL_MS = 4_000;

export interface InvoiceBatch {
  account_id: string;
  invoices?: ShamCashInvoice[];
}

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    @InjectRepository(Product) private readonly products: Repository<Product>,
    private readonly settings: SettingsService,
    private readonly shamcash: ShamCashService,
  ) {}

  /* ───────────── Availability ───────────── */

  async availability() {
    const settings = await this.settings.get();
    const reason = !settings.shamcashEnabled
      ? 'disabled'
      : this.shamcash.mode === 'off'
        ? 'no_token'
        : !settings.exchangeRate
          ? 'no_exchange_rate'
          : null;
    return { available: reason === null, reason, testMode: this.shamcash.mode === 'test' };
  }

  async adminStatus() {
    const settings = await this.settings.get();
    return {
      mode: this.shamcash.mode,
      enabled: settings.shamcashEnabled,
      exchangeRate: settings.exchangeRate,
      webhookConfigured: this.shamcash.webhookConfigured,
    };
  }

  /* ───────────── Checkout ───────────── */

  async create(dto: CreateShamCashOrderDto) {
    const { available, reason } = await this.availability();
    if (!available) {
      throw new ServiceUnavailableException(
        reason === 'no_exchange_rate'
          ? 'الدفع عبر شام كاش غير متاح حالياً: لم يُحدَّد سعر الصرف بعد'
          : 'الدفع عبر شام كاش غير متاح حالياً',
      );
    }
    const settings = await this.settings.get();
    const items = await this.priceItems(dto.items);
    const subtotal = round2(items.reduce((sum, i) => sum + i.price * i.quantity, 0));
    const rate = settings.exchangeRate!;

    const order = await this.orders.save(
      this.orders.create({
        code: await this.uniqueCode(),
        items,
        customer: {
          name: dto.customer.name.trim(),
          phone: dto.customer.phone.trim(),
          city: dto.customer.city.trim(),
          address: dto.customer.address.trim(),
          notes: dto.customer.notes?.trim() || undefined,
        },
        subtotal,
        subtotalCurrency: settings.currencySymbol,
        exchangeRate: rate,
        // Whole Syrian pounds, rounded the same way the storefront shows ≈ prices (formatSecondary).
        amount: Math.round(subtotal * rate),
        currency: 'SYP',
        isTest: this.shamcash.mode === 'test',
      }),
    );

    try {
      await this.openInvoice(order, settings.storeName);
    } catch (error) {
      await this.orders.delete(order.id);
      throw error;
    }
    return this.publicView(order);
  }

  /** Public order status. Checks ShamCash for news while the payment is still open. */
  async findPublic(id: string) {
    const order = await this.findOrFail(id);
    await this.refreshIfDue(order);
    return this.publicView(order);
  }

  /** Opens a fresh invoice (same amount) after the previous one expired unpaid. */
  async renew(id: string) {
    const order = await this.findOrFail(id);
    await this.refreshIfDue(order, true);
    if (order.paymentStatus !== 'expired') {
      throw new ConflictException('لا يمكن تجديد مهلة الدفع لهذا الطلب');
    }
    const settings = await this.settings.get();
    await this.openInvoice(order, settings.storeName);
    return this.publicView(order);
  }

  /** The customer sent the money but forgot the note: match by the transaction number. */
  async verify(id: string, transactionId: string) {
    const order = await this.findOrFail(id);
    if (order.paymentStatus !== 'pending' && order.paymentStatus !== 'expired') {
      throw new ConflictException('هذا الطلب لا ينتظر دفعة');
    }
    if (order.isTest) {
      await this.applyInvoice(order, this.simulatedPayment(order, transactionId));
      return this.publicView(order);
    }
    await this.shamcash.verifyPayment(order.invoiceId!, transactionId);
    order.verificationStatus = 'pending';
    order.lastCheckedAt = null;
    await this.orders.save(order);
    return this.publicView(order);
  }

  /** Test mode only: pretend the customer paid the full amount. */
  async simulatePayment(id: string) {
    const order = await this.findOrFail(id);
    if (!order.isTest || this.shamcash.mode !== 'test') {
      throw new NotFoundException('غير متاح');
    }
    if (order.paymentStatus !== 'pending') throw new ConflictException('هذا الطلب لا ينتظر دفعة');
    await this.applyInvoice(order, this.simulatedPayment(order, String(randomInt(1_000_000, 9_999_999))));
    return this.publicView(order);
  }

  /* ───────────── Webhook ───────────── */

  async handleInvoiceWebhook(batches: InvoiceBatch[]) {
    for (const batch of Array.isArray(batches) ? batches : []) {
      for (const invoice of batch.invoices ?? []) {
        const order = await this.orders.findOneBy({ invoiceId: invoice.invoice_id });
        if (!order) {
          this.logger.warn(`Webhook for unknown invoice ${invoice.invoice_id}`);
          continue;
        }
        await this.applyInvoice(order, invoice);
      }
    }
  }

  /* ───────────── Dashboard ───────────── */

  async findMany(query: OrdersQueryDto) {
    const { page, limit, search, paymentStatus, fulfillmentStatus } = query;
    const qb = this.orders.createQueryBuilder('o').orderBy('o.createdAt', 'DESC');
    if (paymentStatus) qb.andWhere('o.paymentStatus = :paymentStatus', { paymentStatus });
    if (fulfillmentStatus) qb.andWhere('o.fulfillmentStatus = :fulfillmentStatus', { fulfillmentStatus });
    if (search?.trim()) {
      qb.andWhere(
        "(o.code ILIKE :term OR o.customer->>'name' ILIKE :term OR o.customer->>'phone' ILIKE :term)",
        { term: `%${search.trim()}%` },
      );
    }
    const [items, total] = await qb.skip((page - 1) * limit).take(limit).getManyAndCount();
    return paginate(items, total, page, limit);
  }

  async findOneAdmin(id: string, refresh = false) {
    const order = await this.findOrFail(id);
    if (refresh) await this.refreshIfDue(order, true);
    return order;
  }

  async update(id: string, dto: UpdateOrderDto) {
    const order = await this.findOrFail(id);
    order.fulfillmentStatus = dto.fulfillmentStatus;
    return this.orders.save(order);
  }

  async counts() {
    const rows = await this.orders
      .createQueryBuilder('o')
      .select('o.paymentStatus', 'status')
      .addSelect('COUNT(*)::int', 'count')
      .groupBy('o.paymentStatus')
      .getRawMany<{ status: PaymentStatus; count: number }>();
    return Object.fromEntries(rows.map((r) => [r.status, r.count]));
  }

  /* ───────────── Internals ───────────── */

  private async findOrFail(id: string) {
    const order = await this.orders.findOneBy({ id });
    if (!order) throw new NotFoundException('الطلب غير موجود');
    return order;
  }

  /** Prices come from the database, never from the browser. */
  private async priceItems(input: CreateShamCashOrderDto['items']): Promise<OrderItem[]> {
    const quantities = new Map<string, number>();
    for (const { productId, quantity } of input) {
      quantities.set(productId, (quantities.get(productId) ?? 0) + quantity);
    }
    const products = await this.products.findBy({ id: In([...quantities.keys()]), isPublished: true });
    if (products.length !== quantities.size) {
      throw new BadRequestException('بعض المنتجات في سلتك لم تعد متوفرة، حدّث السلة ثم حاول مجدداً');
    }
    return products.map((product) => {
      const quantity = quantities.get(product.id)!;
      if (product.stock < quantity) {
        throw new BadRequestException(
          product.stock > 0
            ? `المتوفر من «${product.name}» ${product.stock} فقط، عدّل الكمية ثم حاول مجدداً`
            : `«${product.name}» نفدت كميته، احذفه من السلة ثم حاول مجدداً`,
        );
      }
      return {
        productId: product.id,
        name: product.name,
        size: product.size,
        image: product.images[0] ?? null,
        price: product.price,
        quantity,
      };
    });
  }

  private async uniqueCode() {
    for (let attempt = 0; attempt < 10; attempt++) {
      const code = `VRD-${randomInt(100_000, 999_999)}`;
      if (!(await this.orders.existsBy({ code }))) return code;
    }
    throw new ServiceUnavailableException('تعذّر إنشاء رقم الطلب، حاول مرة أخرى');
  }

  private async openInvoice(order: Order, storeName: string) {
    const invoice = await this.shamcash.createInvoice({
      orderId: order.id,
      paymentNote: order.code,
      amount: order.amount,
      currency: 'SYP',
      expiresInMinutes: INVOICE_MINUTES,
      storeName,
      idempotencyKey: `${order.id}:${randomBytes(6).toString('hex')}`,
    });
    order.paymentStatus = 'pending';
    order.verificationStatus = null;
    await this.applyInvoice(order, invoice);
  }

  private async refreshIfDue(order: Order, force = false) {
    if (order.paymentStatus !== 'pending' || !order.invoiceId) return;
    if (order.isTest) {
      if (order.expiresAt && order.expiresAt.getTime() < Date.now()) {
        order.paymentStatus = 'expired';
        await this.orders.save(order);
      }
      return;
    }
    if (!force && order.lastCheckedAt && Date.now() - order.lastCheckedAt.getTime() < REFRESH_INTERVAL_MS) return;
    try {
      await this.applyInvoice(order, await this.shamcash.getInvoice(order.invoiceId));
    } catch (error) {
      // Keep showing the last known state; the next poll or the webhook will catch up.
      this.logger.warn(`Could not refresh order ${order.code}: ${(error as Error).message}`);
    }
  }

  private async applyInvoice(order: Order, invoice: ShamCashInvoice) {
    const wasPaid = order.paymentStatus === 'paid' || order.paymentStatus === 'partial';
    order.invoiceId = invoice.invoice_id;
    order.receiverAddress = invoice.receiver_address ?? order.receiverAddress;
    order.receiverName = invoice.receiver_name ?? order.receiverName;
    order.expiresAt = invoice.expires_at ? new Date(invoice.expires_at) : order.expiresAt;
    order.amountPaid = Number(invoice.amount_paid ?? 0);
    order.paymentResult = invoice.payment_result;
    order.requiresReview = !!invoice.requires_review;
    order.transactionId = invoice.payment?.transaction_id ?? order.transactionId;
    order.paidAt = invoice.paid_at ? new Date(invoice.paid_at) : order.paidAt;
    order.verificationStatus = invoice.verification?.status ?? order.verificationStatus;
    order.lastCheckedAt = new Date();

    const next: PaymentStatus =
      invoice.status === 'completed'
        ? invoice.payment_result === 'partial'
          ? 'partial'
          : 'paid'
        : invoice.status === 'expired'
          ? 'expired'
          : invoice.status === 'cancelled'
            ? 'cancelled'
            : 'pending';
    // A confirmed payment is never downgraded by a later expiry/cancel notice.
    if (!wasPaid || next === 'paid' || next === 'partial') order.paymentStatus = next;

    if (order.paymentStatus === 'paid' && !order.stockDeducted) {
      for (const item of order.items) {
        await this.products
          .createQueryBuilder()
          .update(Product)
          .set({ stock: () => `GREATEST(stock - ${Number(item.quantity)}, 0)` })
          .where('id = :id', { id: item.productId })
          .execute();
      }
      order.stockDeducted = true;
    }
    await this.orders.save(order);
  }

  private simulatedPayment(order: Order, transactionId: string): ShamCashInvoice {
    const now = new Date().toISOString();
    return {
      invoice_id: order.invoiceId!,
      status: 'completed',
      active: false,
      expires_at: (order.expiresAt ?? new Date()).toISOString(),
      paid_at: now,
      amount: String(order.amount),
      currency: order.currency,
      amount_paid: String(order.amount),
      amount_remaining: '0',
      requires_review: false,
      payment_note: order.code,
      receiver_address: order.receiverAddress ?? '',
      receiver_name: order.receiverName,
      payment_result: 'exact',
      order_id: order.id,
      payment: {
        transaction_id: transactionId,
        amount: String(order.amount),
        currency: order.currency,
        occurred_at: now,
        sender_address: '0000000000000000000000000000test',
      },
    };
  }

  /** What the customer's payment page may see (no phone/address). */
  private publicView(order: Order) {
    return {
      id: order.id,
      code: order.code,
      paymentStatus: order.paymentStatus,
      amount: order.amount,
      currency: order.currency,
      amountPaid: order.amountPaid,
      amountRemaining: Math.max(0, round2(order.amount - order.amountPaid)),
      receiverAddress: order.receiverAddress,
      receiverName: order.receiverName,
      paymentNote: order.code,
      expiresAt: order.expiresAt,
      paidAt: order.paidAt,
      verificationStatus: order.verificationStatus,
      subtotal: order.subtotal,
      subtotalCurrency: order.subtotalCurrency,
      items: order.items.map(({ name, size, image, price, quantity }) => ({ name, size, image, price, quantity })),
      customerName: order.customer.name,
      isTest: order.isTest,
      createdAt: order.createdAt,
    };
  }
}

function round2(value: number) {
  return Math.round(value * 100) / 100;
}
