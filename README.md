# Verdan — Single-vendor e-commerce

A full-stack, Arabic (RTL), black & gold storefront for natural herbs and powders, with a dashboard for **products** and **product videos**.
Customers build a cart and send the order as a pre-filled message over **WhatsApp** or **Telegram**.

| Part | Stack |
|---|---|
| `frontend/` | Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Axios · TanStack React Query |
| `backend/`  | NestJS 12 (ESM) · TypeORM · class-validator · JWT · Multer uploads · Swagger |
| Database    | PostgreSQL 17 (Docker) |

---

## Quick start

Prerequisites: Node.js 20+ and Docker Desktop (running).

```bash
# 1. Database
docker compose up -d

# 2. API  →  http://localhost:4000/api   (docs: http://localhost:4000/api/docs)
cd backend
npm install
npm run start:dev

# 3. (optional, new terminal) demo categories + products
cd backend
npm run seed

# 4. Website  →  http://localhost:3001
cd frontend
npm install
npm run dev -- -p 3001
```

Dashboard: **http://localhost:3001/dashboard**
First admin (created automatically on first API start, from `backend/.env`):

- Email: `admin@verdan.com`
- Password: `Admin@12345` → **change it** in Dashboard → الإعدادات → الحساب

> Port 3000 works too (`npm run dev`); both 3000 and 3001 are allowed in `FRONTEND_URL`.

### First things to do in the dashboard
1. **الإعدادات** → add your WhatsApp number (international format, digits only, e.g. `9639xxxxxxxx`) and Telegram username. Until one is set, the checkout buttons are disabled.
2. **التصنيفات** → create categories.
3. **المنتجات** → add products with images.
4. **الفيديوهات** → upload videos, link each to a product, and turn on **عرض سينمائي** to feature it full-screen on the home page.

---

## Features

### Storefront (`/`)
- Hero with an arch-shaped window that plays the first showcase video.
- **Cinematic chapters**: every showcase video becomes a full-screen sticky section (the next one slides over the previous) with the linked product's price and an add-to-cart button. Videos only play while on screen.
- Featured products, categories, video reels (modal player), "how to order" steps, contact band.
- `/shop`: category filter, search, sort, pagination (state kept in the URL).
- `/products/[slug]`: gallery, quantity, add to cart / order now, product videos, related products.
- `/videos`: all published videos.
- Cart drawer + `/checkout`: delivery form (remembered on the device), prices refreshed from the server, message preview, **order via WhatsApp / Telegram**.
- Prices in the main currency plus an optional second currency (e.g. ل.س) via an exchange rate.

### Order message
Built in [`frontend/src/lib/order-message.ts`](frontend/src/lib/order-message.ts):

```
مرحباً، أود تقديم الطلب التالي:

المنتج: سدر
الحجم: 150 غ
الكمية: 2
السعر: $13
──────────
المجموع: $13 (≈ 169,000 ل.س)

معلومات التوصيل:
الاسم: …
الهاتف: …
المدينة: …
العنوان: …
```

WhatsApp opens `wa.me/<number>?text=…`; Telegram opens `t.me/<username>?text=…`. Some Telegram clients ignore pre-filled text, so the message is also copied to the clipboard.

### ShamCash payments
An optional third checkout option, «ادفع عبر شام كاش», built on the [ShamCash API](https://shamcash-api.com/en/docs).

1. The customer fills in the delivery form and taps the button. The API prices the cart from the database (never from the browser), converts it to Syrian pounds with the exchange rate from Settings, saves an order (`VRD-######`) and creates a 30-minute ShamCash invoice.
2. `/pay/[id]` shows the amount, the receiving account and the order number to write as the transfer note, each with a copy button. The page checks the invoice every few seconds.
3. When ShamCash matches the transfer, the order becomes **paid**, stock is deducted once and the customer's cart is cleared. If they forgot the note, they can enter the transaction number instead. Expired invoices can be renewed from the same page.
4. Orders appear in **Dashboard → الطلبات**, where you set the fulfilment status (new → processing → shipped → delivered).

The ShamCash token stays on the server; the browser only talks to this API.

**Modes** (`backend/.env`):

| `SHAMCASH_API_TOKEN` | Mode |
|---|---|
| set | **Live**: real invoices on your linked ShamCash account |
| empty, development | **Test**: simulated invoices with a «محاكاة دفع ناجح» button; no real money |
| empty, `NODE_ENV=production` | **Off**: the button is hidden |

**Going live**
1. Create an account on shamcash-api.com, link your ShamCash wallet and pick a paid plan (invoices need one).
2. Put the API token in `SHAMCASH_API_TOKEN` (and `SHAMCASH_ACCOUNT_ID` if you link more than one account), then restart the API.
3. In **Settings**, set the Syrian pound exchange rate and turn on «إظهار ادفع عبر شام كاش». The card there shows whether the connection is live.
4. Once the API is deployed on HTTPS, register the webhook so payments confirm instantly even if the customer closes the page:
   ```bash
   curl -X PUT https://api.shamcash-api.com/v1/webhook \
     -H "Authorization: Bearer $SHAMCASH_API_TOKEN" -H "Content-Type: application/json" \
     -d '{"url":"https://<your-api-host>/api/shamcash"}'
   ```
   Copy the `signing_secret` from the response into `SHAMCASH_WEBHOOK_SECRET` and restart. Deliveries are verified with the `X-ShamCash-Signature` HMAC; unsigned or stale requests are rejected. Without a webhook, the pay page and the dashboard's «تحقّق من شام كاش الآن» poll the invoice instead.

### Dashboard (`/dashboard`)
- JWT login; overview stats; latest products/videos.
- **Products**: search/filter, publish & feature toggles, create/edit with multi-image upload (drag & drop, reorder, cover = first image), discount price, stock (0 = sold out), size label, category, sort order.
- **Videos**: upload with progress bar (MP4/WEBM/MOV up to 300 MB), poster image, link to product, publish & showcase toggles, preview.
- **Orders**: ShamCash orders with search, payment-status filter, details and fulfilment status.
- **Categories**, **Settings** (store name, tagline, WhatsApp/Telegram, order greeting with live preview, announcement bar, currencies, ShamCash, social links, password change).

---

## Project structure

```
noir-and-or/
├── docker-compose.yml          # PostgreSQL (host port 5433)
├── backend/
│   ├── .env                    # local config (not committed) — see .env.example
│   ├── uploads/                # uploaded images & videos (served at /uploads)
│   └── src/
│       ├── auth/               # admin entity, login, JWT guard, change password
│       ├── products/  videos/  categories/  settings/
│       ├── orders/             # ShamCash orders, pay page API, webhooks, admin orders
│       ├── shamcash/           # ShamCash API client + webhook signature check
│       ├── uploads/            # multipart upload endpoints
│       ├── dashboard/          # stats endpoint
│       ├── common/             # slug/pagination utils, file deletion
│       └── seed.ts             # demo data
└── frontend/
    └── src/
        ├── app/(store)/        # storefront routes
        ├── app/dashboard/      # login + panel routes
        ├── components/         # brand, ui, store, dashboard
        └── lib/                # api (axios), queries (React Query), cart, formatting, order message
```

### API overview
Public: `GET /api/products`, `GET /api/products/:slug`, `GET /api/categories`, `GET /api/videos`, `GET /api/settings`
Payments: `GET /api/payments/shamcash`, `POST /api/orders/shamcash`, `GET /api/orders/:id`, `POST /api/orders/:id/renew|verify`
Webhooks (signed by ShamCash): `POST /api/shamcash/invoice`, `POST /api/shamcash/transactions`
Auth: `POST /api/auth/login`, `GET /api/auth/me`, `PATCH /api/auth/password`
Admin (Bearer token): `/api/admin/products`, `/api/admin/videos`, `/api/admin/categories` (CRUD), `PUT /api/admin/settings`, `GET /api/admin/stats`, `POST /api/admin/uploads/image|video`, `/api/admin/orders`, `GET /api/admin/payments/shamcash`
Full interactive docs: `/api/docs`.

---

## Customising

- **Logo**: `frontend/public/logo.png` (gold on transparent) and `frontend/public/icon.png` (browser tab icon). Replace the files to change them; the path is set in [`frontend/src/lib/brand.ts`](frontend/src/lib/brand.ts).
- **Colours**: brand black `#000000` and gold `#c6a15b`, as tokens at the top of [`frontend/src/app/globals.css`](frontend/src/app/globals.css) (`ink-950` and `gold-300`).
- **Fonts**: the store name uses Bodoni 72 Italic where installed (Apple devices) and Bodoni Moda Italic elsewhere (`.wordmark` in globals.css). Amiri for headings, prices and numerals; IBM Plex Sans Arabic for body text. Loaded in [`frontend/src/app/layout.tsx`](frontend/src/app/layout.tsx).
- **Surfaces**: the whole site is black. Add `surface-dark` to a section to make it a slightly deeper band with hairline edges.
- **Demo photos**: the hero (`frontend/public/hero.jpg`), story image (`frontend/public/story.jpg`) and the demo product photos (`backend/uploads/images/stock-*.jpg`) are free Unsplash images for development only — replace them with your own product photography before launch.

## Before production
- Set a long random `JWT_SECRET`, a strong `ADMIN_PASSWORD`, and `DB_SYNC=false` (use TypeORM migrations).
- Put uploads behind a CDN/object storage (S3, R2…) if you expect heavy video traffic.
- Set `NEXT_PUBLIC_API_URL` to the public API address and `FRONTEND_URL` to the site's origin.
- For ShamCash, set `NODE_ENV=production` so test mode can never appear, and follow **Going live** above.
