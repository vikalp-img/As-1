# 5-Minute Demo Recording Script

Use this checklist while recording your walkthrough video (aim for ~4:30–5:00):

1. **0:00 – 0:30 · Intro & Architecture**
   - Show the live/local storefront briefly and mention the layered backend (`routes → controllers → services → models`), feature-based frontend, integer cents pricing, and MongoDB transactions.
2. **0:30 – 1:15 · Auth & Security**
   - Register a new customer account (or log in).
   - Briefly point out the 15-min access token in memory + rotated `httpOnly` refresh cookie (DevTools → Application → Cookies).
   - Try visiting `/admin` as a customer → redirected away cleanly (RBAC).
3. **1:15 – 2:15 · Browse, Search, Filters & Product Detail**
   - Browse `/products`, type a search term (400ms debounce), apply category + price range + sort.
   - Refresh the page → show URL-synced filters persist cleanly.
   - Open a product detail page → gallery, stock status, related products, reviews section.
4. **2:15 – 3:00 · Cart & Guest Merge**
   - Show guest cart adding items and quantity capped at stock (or logged-in server cart with optimistic updates).
   - Open cart drawer and `/cart` page showing server-computed subtotal, shipping, and total.
5. **3:00 – 4:00 · Multi-Step Checkout & Stripe Test Payment**
   - Step 1: Shipping address → Step 2: Order review → Step 3: Reserve stock & Stripe Payment Element.
   - Pay with test card `4242 4242 4242 4242` → show confirmation page updating via signed webhook.
   - Show order history and detail page.
6. **4:00 – 4:45 · Admin Panel**
   - Sign in as admin → Dashboard stat cards, 14-day revenue chart, top 5 selling products, low-stock (`<5`) alert list.
   - Orders table → filter by status, mark paid order `shipped` → `delivered`.
   - Products table → inline stock update (refresh to confirm persistence).
7. **4:45 – 5:00 · Wrap-up & Tests**
   - Show `npm test` passing in backend (including concurrent last-unit race test) and frontend (cart RTL test).
