# Graphketing Mini Store (MERN E-Commerce)

Production-style e-commerce mini store refactored from existing Express/MongoDB and React/Vite starters into a strict layered backend and feature-based frontend.

## Live Demo & Links

- **Frontend (Vercel):** https://graphketing-store-web.vercel.app
- **Backend API (Vercel Serverless):** https://graphketing-store-api.vercel.app/api/v1
- **GitHub Repository:** https://github.com/vikalp-img/As-1
- **API Docs:** [docs/openapi.yaml](docs/openapi.yaml)
- **ER Diagram:** [docs/ER-DIAGRAM.md](docs/ER-DIAGRAM.md)
- **5-Minute Demo Script:** [docs/VIDEO-SCRIPT.md](docs/VIDEO-SCRIPT.md)
- **Submission Email Draft:** [docs/SUBMISSION-EMAIL.md](docs/SUBMISSION-EMAIL.md)

---

## Architecture Overview

```text
backend/
  src/
    config/       # Zod fail-fast env validation, MongoDB, Winston secret-redacting logger, Stripe, Cloudinary
    constants/    # HTTP status codes, roles, order status transitions, shipping constants
    models/       # User, Category, Product, Cart, Order, Review, StripeEvent
    routes/       # Thin route definitions mounted under /api/v1
    controllers/  # Thin HTTP layer (parse req, invoke service, return { success, message, data?, meta? })
    services/     # All business logic (auth rotation, atomic stock transactions, Stripe webhook, reviews, stats)
    middlewares/  # Auth/RBAC guard, Zod validator, Multer memory upload, rate limits, central error handler
    validators/   # Zod schemas per resource
    utils/        # ApiError, asyncHandler, money (integer cents), pagination, slug, JWT/hash tokens
    jobs/         # node-cron pending-order expiry (>30 min) releasing reserved stock
  scripts/seed.js # Idempotent seed (1 admin, 3 categories, 33 products)
  tests/          # Jest + Supertest integration suite on MongoMemoryReplSet

frontend/
  src/
    app/          # Redux Toolkit store (client state only) & AppProviders (QueryClient + ErrorBoundary + AuthBootstrap)
    features/     # auth, products, cart, checkout, orders, reviews, admin (api/, components/, hooks/, pages/)
    components/   # Shared UI primitives (Button, Input, Badge, Skeleton, Spinner, EmptyState, ErrorState) & layout
    lib/          # Single Axios instance (401 refresh-once + retry), QueryClient, Intl.NumberFormat formatters, env check
    routes/       # Lazy-loaded React Router routes, ProtectedRoute, RoleGuard
```

---

## Local Setup

### Prerequisites
- Node.js **20+**
- MongoDB **replica set** (required for multi-document transactions — [MongoDB Atlas](https://www.mongodb.com/atlas) free tier or `docker compose up mongo`)
- Stripe test-mode keys & Cloudinary free-tier keys

### 1. Configure Environment Variables

Copy `.env.example` in both folders and fill in your real values:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

The backend validates every required variable with Zod at startup and **fails fast** if any required variable is missing.

### 2. Install Dependencies

```bash
npm --prefix backend install
npm --prefix frontend install
```

### 3. Seed Database (Idempotent)

```bash
npm --prefix backend run seed
```

Creates:
- 1 admin user (`ADMIN_SEED_EMAIL` / `ADMIN_SEED_PASSWORD` from `backend/.env`)
- 3 categories (`Electronics`, `Apparel`, `Home & Living`)
- 33 products across the 3 categories (including low-stock `<5` and `0` stock test items)

### 4. Run Both Apps

```bash
# Terminal 1 — Backend (http://localhost:5000)
npm --prefix backend run dev

# Terminal 2 — Frontend (http://localhost:5173)
npm --prefix frontend run dev
```

Verify health: `GET http://localhost:5000/health` and `GET http://localhost:5000/api/v1/health`.

### Alternative: Docker Compose (with MongoDB Replica Set)

```bash
docker compose up --build
```

---

## Environment Variables

### Backend (`backend/.env.example`)
| Variable | Purpose |
|---|---|
| `NODE_ENV`, `PORT`, `APP_NAME`, `API_PREFIX` | Server config |
| `MONGODB_URI` | MongoDB replica-set connection URI |
| `CORS_ORIGIN`, `CLIENT_URL` | Comma-separated CORS allow-list |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | JWT signing secrets (min 20 chars) |
| `JWT_ACCESS_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN` | `15m` access / `7d` refresh |
| `COOKIE_SECURE` | Set `true` in production HTTPS |
| `BCRYPT_SALT_ROUNDS` | Cost factor (≥10) |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_CURRENCY` | Stripe test keys |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Product image uploads |
| `CRON_ENABLED`, `ORDER_EXPIRY_MINUTES`, `ORDER_EXPIRY_CRON` | Auto-cancel pending orders >30 min |
| `ADMIN_SEED_NAME`, `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD` | Idempotent seed admin |

### Frontend (`frontend/.env.example`)
| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Backend base URL including `/api/v1` |
| `VITE_STRIPE_PUBLISHABLE_KEY` | Stripe test publishable key (`pk_test_...`) |

---

## Testing Stripe Checkout Locally

1. Start the Stripe CLI listener pointing at the raw-body webhook route:
   ```bash
   stripe listen --forward-to http://localhost:5000/api/v1/payments/webhook
   ```
2. Copy the printed `whsec_...` signing secret into `backend/.env` as `STRIPE_WEBHOOK_SECRET`.
3. Use Stripe test card **`4242 4242 4242 4242`** (any future expiry, any 3-digit CVC, any ZIP).
4. Replaying an event (`stripe events resend <evt_id>`) returns `{ received: true, duplicate: true }` and never double-processes the order.

---

## Running Automated Tests & Checks

```bash
# Backend ESLint + Jest/Supertest integration tests (incl. concurrency race test)
npm --prefix backend run lint
npm --prefix backend test

# Frontend oxlint + Vitest/RTL cart tests + production build
npm --prefix frontend run lint
npm --prefix frontend test
npm --prefix frontend run build
```

---

## Key Design Decisions

1. **JavaScript (ESM) over TypeScript (aligned with existing repo)**: Both provided starter repos used modern ESM JavaScript (`"type": "module"`). Per the brief's convention-alignment rule, we kept clean JavaScript + Zod runtime validation and selected **Live deployment (Vercel + MongoDB Atlas)**, **Automated tests**, and **Docker Compose (MongoDB replica set)** as the 3 bonus tasks.
2. **Integer Paise Currency Everywhere (INR)**: Prices, subtotals, shipping fees (`₹99` flat, free ≥ `₹999`), and order totals are stored and computed exclusively as integer paise on the backend and formatted via `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })` on the frontend.
3. **Atomic Stock Consistency**: Order creation runs inside `session.withTransaction(...)` using conditional `findOneAndUpdate({ _id, isDeleted: false, stock: { $gte: qty } }, { $inc: { stock: -qty } })`. Simultaneous buyers racing for the last unit serialize cleanly: exactly one succeeds (`201`), all others get `409 Conflict`. Cancellation and the 30-minute expiry cron reuse the exact same atomic restore transaction.
4. **Refresh Token Rotation + Reuse Detection**: Refresh tokens live solely in `httpOnly` cookies, include a unique `jti`, and only their SHA-256 hash is persisted. Reusing an already-rotated token immediately clears the stored hash and returns `401`. Access tokens stay strictly in Redux memory (never `localStorage`).
5. **Idempotent Raw-Body Stripe Webhook**: `/api/v1/payments/webhook` is mounted with `express.raw()` *before* `express.json()`. A dedicated `StripeEvent` collection with a unique index on `eventId` prevents duplicate processing across concurrent retries.
6. **TanStack Query vs Redux Split**: Server state (products, categories, cart, orders, reviews, admin metrics) lives in TanStack Query. Redux Toolkit holds only client UI/session state (in-memory access token, user profile, guest localStorage cart, cart drawer toggle).

---

## Performance & Bundle Report

Production Vite build output (`frontend/dist`):
- Main app entry chunk (`index-*.js`): **16.66 kB gzipped** (target `< 250 kB`)
- All routes lazy-loaded via `React.lazy` + `Suspense`
- Heavy libraries isolated into separate chunks (`vendor-charts` loaded only on `/admin`, `vendor-stripe` loaded only on `/orders/:id/pay`)
- Product images use `loading="lazy"`, `decoding="async"`, and explicit `width`/`height` attributes to eliminate layout shift (CLS)
- **Lighthouse score (Product List Page):** `<RUN_LIGHTHOUSE_ON_LIVE_OR_PREVIEW_BUILD_AND_RECORD_SCORE>`

---

## Known Limitations & Future Improvements

- **Known limitations:**
  - Single currency (`INR`) configured across catalog and Stripe.
  - Seeded products use Unsplash demo URLs; admin product image upload uses Cloudinary (configured via `CLOUDINARY_*` env vars).
  - Local `mongodb-memory-server` replica set is used for tests; production requires Atlas or a replica-set MongoDB deployment.
- **With more time:**
  - Migrate API and client to strict TypeScript end-to-end.
  - Add email notifications (order confirmation, shipment updates, password reset).
  - Add discount coupons, wishlist persistence, and Redis caching for hot catalog queries.
  - Add Playwright E2E tests covering register → browse → cart → Stripe test checkout → admin fulfillment.
