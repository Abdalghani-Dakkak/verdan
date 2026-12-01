import { createHmac } from 'node:crypto';
import type { ConfigService } from '@nestjs/config';
import { ShamCashError, ShamCashService } from './shamcash.service.js';

const config = (values: Record<string, string | undefined>) =>
  ({ get: (key: string) => values[key] }) as unknown as ConfigService;

const sign = (secret: string, body: string, timestamp = Math.floor(Date.now() / 1000)) =>
  `t=${timestamp},v1=${createHmac('sha256', secret).update(`${timestamp}.`).update(body).digest('hex')}`;

describe('ShamCashService mode', () => {
  it('is live with a token, test without one, off without one in production', () => {
    expect(new ShamCashService(config({ SHAMCASH_API_TOKEN: 'tok' })).mode).toBe('live');
    expect(new ShamCashService(config({})).mode).toBe('test');
    expect(new ShamCashService(config({ NODE_ENV: 'production' })).mode).toBe('off');
  });
});

describe('ShamCashService.isValidWebhook', () => {
  const service = new ShamCashService(config({ SHAMCASH_WEBHOOK_SECRET: 'whsec' }));
  const body = '[{"account_id":"acc_1","invoices":[]}]';

  it('accepts a correct signature over the raw body', () => {
    expect(service.isValidWebhook(Buffer.from(body), sign('whsec', body))).toBe(true);
  });

  it('rejects a wrong secret, a modified body, an old timestamp and a missing header', () => {
    expect(service.isValidWebhook(Buffer.from(body), sign('other', body))).toBe(false);
    expect(service.isValidWebhook(Buffer.from(body + ' '), sign('whsec', body))).toBe(false);
    expect(service.isValidWebhook(Buffer.from(body), sign('whsec', body, Math.floor(Date.now() / 1000) - 600))).toBe(false);
    expect(service.isValidWebhook(Buffer.from(body), undefined)).toBe(false);
  });

  it('rejects everything when no secret is configured', () => {
    const noSecret = new ShamCashService(config({}));
    expect(noSecret.isValidWebhook(Buffer.from(body), sign('whsec', body))).toBe(false);
  });
});

describe('ShamCashService live requests', () => {
  const service = new ShamCashService(
    config({ SHAMCASH_API_TOKEN: 'tok_123', SHAMCASH_ACCOUNT_ID: 'acc_1', SHAMCASH_API_URL: 'https://api.test/v1' }),
  );
  afterEach(() => vi.unstubAllGlobals());

  it('creates an invoice with the documented body, auth and idempotency headers', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ status: 'success', code: 'SUCCESS', message: 'ok', data: { invoice_id: 'inv_1' } }), {
        status: 201,
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const invoice = await service.createInvoice({
      orderId: 'order-1',
      paymentNote: 'VRD-123456',
      amount: 286000,
      currency: 'SYP',
      expiresInMinutes: 30,
      storeName: 'Verdan',
      idempotencyKey: 'order-1:abc',
    });

    expect(invoice.invoice_id).toBe('inv_1');
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.test/v1/invoices');
    expect(init.method).toBe('POST');
    expect(init.headers).toMatchObject({ Authorization: 'Bearer tok_123', 'Idempotency-Key': 'order-1:abc' });
    expect(JSON.parse(init.body as string)).toEqual({
      account_id: 'acc_1',
      payment_note: 'VRD-123456',
      amount: '286000',
      currency: 'SYP',
      expires_in_minutes: 30,
      order_id: 'order-1',
      store_name: 'Verdan',
    });
  });

  it('turns an error envelope into ShamCashError with the documented code', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(
        async () =>
          new Response(
            JSON.stringify({ status: 'error', code: 'PAID_SUBSCRIPTION_REQUIRED', message: 'needs plan', data: null }),
            { status: 403 },
          ),
      ),
    );
    await expect(service.getInvoice('inv_1')).rejects.toMatchObject({ code: 'PAID_SUBSCRIPTION_REQUIRED' });
    await expect(service.getInvoice('inv_1')).rejects.toBeInstanceOf(ShamCashError);
  });

  it('reports network failures as UPSTREAM_UNAVAILABLE', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('ECONNRESET')));
    await expect(service.getInvoice('inv_1')).rejects.toMatchObject({ code: 'UPSTREAM_UNAVAILABLE' });
  });
});
