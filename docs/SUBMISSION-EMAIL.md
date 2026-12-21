Subject: MERN Developer Assessment Submission — E-Commerce Mini Store

Hi Vanshika,

Please find my submission for the Graphketing E-Commerce Mini Store (MERN) technical assessment.

Links:
- GitHub Repository: https://github.com/vikalp-img/As-1
- Live Frontend: https://graphketing-store-web.vercel.app
- Live Backend API: https://graphketing-store-api.vercel.app/api/v1
- API Reference (OpenAPI): https://github.com/vikalp-img/As-1/blob/main/docs/openapi.yaml
- ER Diagram: https://github.com/vikalp-img/As-1/blob/main/docs/ER-DIAGRAM.md
- 5-Minute Walkthrough Video: <REPLACE_WITH_VIDEO_URL>

Highlights of the implementation:
- Layered Express + Mongoose backend (routes → controllers → services → models), Zod validation on all inputs, Helmet, CORS allow-list, rate-limited auth, mongo-sanitize, secret-redacting Winston logger, and fail-fast env validation.
- Auth with 15-min access tokens, rotating httpOnly refresh cookies (SHA-256 hash only + reuse detection), bcrypt (cost ≥10), server-side RBAC, and account deactivation blocking login.
- Transactional order placement using atomic conditional stock decrements (verified with a concurrent last-unit race test: 1 succeeds with 201, 1 fails with 409), transactional stock restoration on cancel, and a 30-minute pending-order expiry cron job.
- Stripe test-mode PaymentIntents with raw-body signature-verified, idempotent webhook processing (`StripeEvent` unique event tracking).
- Verified buyer reviews (delivered order required, once per product) with live `avgRating`/`reviewCount` recalculation.
- Feature-based React 19 + Vite frontend with TanStack Query server state, Redux Toolkit client state, single Axios instance (single-flight 401 refresh + retry), React Hook Form + Zod, optimistic cart updates with rollback, URL-synced catalog filters with 400ms debounce, and lazy-loaded routes (~15.4 kB gz main chunk).
- Admin panel with MongoDB aggregation stats, 14-day revenue chart, order status workflow, inline stock management, product image upload (Cloudinary, max 4), and user management.
- Bonus deliverables: automated backend integration tests (Jest + Supertest + MongoMemoryReplSet) and frontend cart tests (Vitest + React Testing Library), Docker Compose (MongoDB replica set + backend + frontend), GitHub Actions CI, and Render/Vercel deployment configs.

Seeded admin credentials are configured via environment variables (`backend/.env.example`) and documented in the README.

Looking forward to your feedback!

Best regards,
<YOUR_NAME>
<YOUR_PHONE>
