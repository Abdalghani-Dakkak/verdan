import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { HttpException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/** Invoice object as returned by https://api.shamcash-api.com/v1 (fields we use). */
export interface ShamCashInvoice {
  invoice_id: string;
  status: 'pending' | 'completed' | 'expired' | 'cancelled';
  active: boolean;
  expires_at: string;
  paid_at: string | null;
  amount: string | null;
  currency: string | null;
  amount_paid: string;
  amount_remaining: string | null;
  requires_review: boolean;
  payment_note: string | null;
  receiver_address: string;
  receiver_name?: string | null;
  payment_result: 'partial' | 'exact' | 'overpaid' | 'received' | null;
  order_id: string | null;
  payment?: {
    transaction_id: string;
    amount: string;
    currency: string;
    occurred_at: string;
    sender_address: string;
  } | null;
  verification?: { transaction_id: string; status: 'pending' | 'verified' | 'not_found' } | null;
}

export interface CreateInvoiceInput {
  orderId: string;
  paymentNote: string;
  amount: number;
  currency: 'SYP' | 'USD' | 'EUR';
  expiresInMinutes: number;
  storeName?: string;
  /** Reusing the same key + body on a retry returns the same invoice instead of a duplicate. */
  idempotencyKey: string;
}

interface Envelope<T> {
  status: 'success' | 'error';
  code: string;
  message: string;
  data: T;
}

/** Thrown for an error envelope from ShamCash; `code` is the documented error code. */
export class ShamCashError extends HttpException {
  constructor(
    readonly code: string,
    message: string,
    status: number,
  ) {
    super({ statusCode: status, code, message }, status);
  }
}

export type ShamCashMode = 'live' | 'test' | 'off';

/**
 * Thin client for the ShamCash API (shamcash-api.com).
 *
 * - live: SHAMCASH_API_TOKEN is set; every call goes to the real API.
 * - test: no token and not production; invoices are simulated locally so the
 *   whole checkout can be tried without a ShamCash account.
 * - off:  no token in production; ShamCash checkout is unavailable.
 *
 * The token is only ever used here, on the server.
 */
@Injectable()
export class ShamCashService {
  private readonly logger = new Logger(ShamCashService.name);
  private readonly base: string;
  private readonly token?: string;
  private readonly accountId?: string;
  private readonly webhookSecret?: string;
  readonly mode: ShamCashMode;

  constructor(config: ConfigService) {
    this.base = (config.get<string>('SHAMCASH_API_URL') ?? 'https://api.shamcash-api.com/v1').replace(/\/$/, '');
    this.token = config.get<string>('SHAMCASH_API_TOKEN')?.trim() || undefined;
    this.accountId = config.get<string>('SHAMCASH_ACCOUNT_ID')?.trim() || undefined;
    this.webhookSecret = config.get<string>('SHAMCASH_WEBHOOK_SECRET')?.trim() || undefined;
    const production = config.get<string>('NODE_ENV') === 'production';
    this.mode = this.token ? 'live' : production ? 'off' : 'test';
    if (this.mode === 'test') this.logger.warn('ShamCash test mode: payments are simulated (no SHAMCASH_API_TOKEN).');
  }

  get webhookConfigured() {
    return !!this.webhookSecret;
  }

  async createInvoice(input: CreateInvoiceInput): Promise<ShamCashInvoice> {
    if (this.mode === 'test') return this.simulatedInvoice(input);
    return this.request<ShamCashInvoice>('POST', '/invoices', {
      body: {
        ...(this.accountId && { account_id: this.accountId }),
        payment_note: input.paymentNote,
        amount: input.amount.toFixed(input.currency === 'SYP' ? 0 : 2),
        currency: input.currency,
        expires_in_minutes: input.expiresInMinutes,
        order_id: input.orderId,
        ...(input.storeName && { store_name: input.storeName }),
      },
      idempotencyKey: input.idempotencyKey,
    });
  }

  getInvoice(invoiceId: string) {
    return this.request<ShamCashInvoice>('GET', `/invoices/${encodeURIComponent(invoiceId)}`);
  }

  /** Customer forgot the payment note: ask ShamCash to match this transaction ID. */
  verifyPayment(invoiceId: string, transactionId: string) {
    return this.request<{ transaction_id: string; status: string }>(
      'POST',
      `/invoices/${encodeURIComponent(invoiceId)}/verify`,
      { body: { transaction_id: transactionId } },
    );
  }

  /** Checks X-ShamCash-Signature (`t=<unix>,v1=<hex hmac>`) against the raw request body. */
  isValidWebhook(rawBody: Buffer | undefined, signature: string | undefined): boolean {
    const parts = /^t=(\d+),v1=([0-9a-f]{64})$/.exec(signature ?? '');
    if (!parts || !this.webhookSecret || !rawBody) return false;
    const [, timestamp, digest] = parts;
    if (Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp)) > 300) return false;
    const expected = createHmac('sha256', this.webhookSecret).update(`${timestamp}.`).update(rawBody).digest();
    const given = Buffer.from(digest, 'hex');
    return given.length === expected.length && timingSafeEqual(expected, given);
  }

  private simulatedInvoice(input: CreateInvoiceInput): ShamCashInvoice {
    return {
      invoice_id: `test_${randomBytes(8).toString('hex')}`,
      status: 'pending',
      active: true,
      expires_at: new Date(Date.now() + input.expiresInMinutes * 60_000).toISOString(),
      paid_at: null,
      amount: String(input.amount),
      currency: input.currency,
      amount_paid: '0',
      amount_remaining: String(input.amount),
      requires_review: false,
      payment_note: input.paymentNote,
      receiver_address: '0000000000000000000000000000test',
      receiver_name: 'حساب تجريبي',
      payment_result: null,
      order_id: input.orderId,
      payment: null,
    };
  }

  private async request<T>(
    method: 'GET' | 'POST',
    path: string,
    options: { body?: unknown; idempotencyKey?: string } = {},
  ): Promise<T> {
    if (this.mode !== 'live') throw new ServiceUnavailableException('الدفع عبر شام كاش غير مفعّل حالياً');
    let response: Response;
    try {
      response = await fetch(this.base + path, {
        method,
        headers: {
          Authorization: `Bearer ${this.token}`,
          Accept: 'application/json',
          ...(options.body !== undefined && { 'Content-Type': 'application/json' }),
          ...(options.idempotencyKey && { 'Idempotency-Key': options.idempotencyKey }),
        },
        ...(options.body !== undefined && { body: JSON.stringify(options.body) }),
        signal: AbortSignal.timeout(30_000),
      });
    } catch (error) {
      this.logger.error(`ShamCash ${method} ${path} failed: ${(error as Error).message}`);
      throw new ShamCashError('UPSTREAM_UNAVAILABLE', 'تعذّر الاتصال بشام كاش، حاول مرة أخرى بعد قليل', 502);
    }
    const payload = (await response.json().catch(() => null)) as Envelope<T> | null;
    if (!response.ok || payload?.status !== 'success') {
      const code = payload?.code ?? 'FETCH_FAILED';
      this.logger.warn(`ShamCash ${method} ${path} → ${response.status} ${code}: ${payload?.message}`);
      throw new ShamCashError(code, payload?.message ?? 'تعذّر إتمام العملية مع شام كاش', response.ok ? 502 : response.status);
    }
    return payload.data;
  }
}
