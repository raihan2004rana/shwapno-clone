# Shwapno — Supermarket & Grocery E-Commerce Suite

A complete, production-grade **Shwapno-inspired Bangladeshi Supermarket & Grocery E-Commerce** system built with **Next.js (App Router) + TypeScript + Tailwind CSS**, plus **two standalone, single-file, offline-ready HTML exports** bundled with all CSS, JS, and **126 real product photos, banners, and brand logos**.

---

## Highlights & Quick Start

| Mode | How to Run | Notes |
| :--- | :--- | :--- |
| **Offline User Storefront** | Double-click [`User-Panel/Shwapno-User-Panel.html`](User-Panel/Shwapno-User-Panel.html) | Works via `file://` with zero server & zero broken images |
| **Offline Admin & POS Panel** | Double-click [`Admin-Panel/Shwapno-Admin-Panel.html`](Admin-Panel/Shwapno-Admin-Panel.html) | Full Admin CRUD + POS terminal + Security Login Gate |
| **Next.js Dev / Prod App** | `npm install && npm run dev` | Open `http://localhost:3000` (Storefront) & `/admin` |

### Useful Scripts

```bash
npm install               # Install dependencies
npm run dev               # Start Next.js development server
npm run typecheck         # Run TypeScript check (tsc --noEmit)
npm run build             # Build Next.js production bundle (8 routes)
npm run build:standalone  # Rebuild both standalone offline HTML exports
```

---

## Storefront Features (User Panel)

Designed closely after **shwapno.com** on a clean white (`#FFFFFF`) canvas with signature **Red (`#EE1C25`) / Yellow (`#FFD400`) / Emerald** accents:

- **Top Red Header & White Sub-Nav:** Official **স্বপ্ন** logo & favicon, delivery location selector, live autocomplete search (EN + বাংলা + brand + tags), `Download App Now` pill, **EN / বাংলা** language toggle, Wishlist counter, `Sign in / Sign up` session modal, floating right-edge Cart Bag widget, and **`☰ SHOP BY CATEGORY`** floating dropdown overlay (stays on current page; closes on outside click or `Esc`).
- **Complete Homepage Sections:**
  - Two-column Hero (11-category vertical sidebar + carousel slider + 5 real-photo quick tiles)
  - 4 separate Service Trust Cards (`60 Mins Delivery`, `Authorized Products`, `Customer Service Support`, `Flexible Payments`)
  - `RECOMMENDED FOR YOU` (6-col row with `OFF` tags, `Most Picked` / `Top Seller` badges, variant dropdowns)
  - `WEEKDAY DEALS!!!` (slate-blue frame, live countdown timer, filter pills + tall `Special Savings!` card)
  - `MEGA DEALS` banner & `REFRESH WITH PERSONAL CARE`
  - `HOT & TRENDING RIGHT NOW`
  - `BEST DEALS!` sky-blue banner + `UNILEVER WEEK` + `EVERYDAY CLEANING ESSENTIALS` (`Buy & Save`) + `SNACKS, NOODLES & MORE` (`B2G1`)
  - `TRENDING THIS WEEK` + Dark textured `TODAY'S FEATURED FINDS` + `SPICE UP YOUR COOKING GAME`
  - `BODY SPRAY & PERFUME` + flipped `HAPPY HOUR!!!` (tabbed `Atta Maida & Suji` / `Rice & Dal` / `Mustard Oil`) + aqua spice row
  - Rounded green `Fresh Vegetables` banner + `DAILY NECESSITIES` tabbed showcase + `DIABETIC CORNER` (`New`)
  - Asymmetric `Fresh Meat` / `Fresh Fish` / `STOCK UP ON ESSENTIALS` collage
  - 7-Brand real logo strip, `Affordable Monthly Grocery Deals!`, `Shwapno Coverage area` (8 cities), and official-style light-gray footer
- **Dedicated Campaign Pages (Active Red Highlight):**
  - **`GREAT DEALS`** — 3×2 pure full-content clickable campaign banner grid (`Daily-needs`, `best-deals`, `limited-offer`, `favourite-brands`, `mega-deals`, `household-deals`)
  - **`WINTER ESSENTIALS`** — `winter-hero`, `winter-imported`, `winter-k-beauty` WebP banners + imported skincare products
  - **`UNILEVER-STOCK & SAVE`** — `unilever-hero` banner, `Sort By` pills (`Default`, `Best sale`, `Price asc`, `Price desc`, `Newest`), blue countdown timer, and strict Unilever brand filtering (13 items)
  - **`BUY & SAVE MORE`** — `buy&savemore-hero` & `buy&savemore-discover-banner` + `Buy & Save` / `B1G1` / `B2G1` / `B3G1` bundles
  - **`OUR BRANDS`** — 6-column `All Brands` page showcasing **29 real brand logos** (clicking any brand filters the catalog)
  - **`WOMEN'S CORNER`** — `womens-hero` & `womens-exclusive` banners + 12 real packshot products (`Freedom`, `Whisper`, `Senora`, `Sofy`, `Veet`)
- **Full Shopping & Privacy Flows:**
  - **Product Detail Modal:** variants, specs, stock status, wishlist sync, and live customer review submission
  - **Cart Drawer:** free-delivery progress bar (৳1,000 threshold), coupon application, quantity steppers
  - **Wishlist Drawer:** live-synced with all catalog updates
  - **Guest-Isolated Checkout & Order Tracking:** zero hardcoded personal customer data; each browser session gets its own isolated `guestId` and 5-step order status timeline
  - **Intelligent Help Center Chatbot:** supports **English, বাংলা, and Banglish** (`under 200`, `chal er dam koto`, `best rated`, coupons, delivery FAQ, outlets) with inline clickable product cards

---

## Admin & POS Dashboard

| Role | Email | Password | Security PIN |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@shwapno-demo.com` | `admin123` | `2026` |
| **Store Manager** | `manager@shwapno-demo.com` | `manager123` | `1122` |

- **Security Login Gate:** Demo Credentials quick-fill buttons, 5-minute inactivity auto-lock (with PIN unlock & manual Lock button), and 5-attempt / 60-second brute-force lockout
- **Executive Dashboard & Analytics:** KPI cards, 7-day Revenue chart, Top Categories breakdown, Low Stock queue, Recent Orders
- **Product Master CRUD:** Add/edit/delete across all **115+ products**, Hot Deal / New Arrival / Offer flags, and **offline HTML5 Canvas-compressed image upload** (max 480×480 JPEG base64)
- **POS Terminal:** Fast item search & billing cart, inline discount, Cash/Card/bKash/Nagad/Rocket payments, change calculator, stock deduction, and printable receipt
- **Live Orders & Status Management**, **Categories & Banners**, **Customers & Loyalty Tiers**, **Announcements & Coupons Broadcaster**, **Reviews Moderation**, **Careers & Applicants**, and **Audit Log / Firebase Sync Status**

---

## Demo Coupons

| Code | Offer | Min Order |
| :--- | :--- | :--- |
| `SHWAPNO10` | 10% off (max ৳200) | ৳500 |
| `FRESH150` | Flat ৳150 off | ৳1,500 |
| `FREEDEL` | Free express delivery | ৳600 |
| `EID20` | 20% off (max ৳400) | ৳2,000 |

---

## Firebase Cloud Sync (Offline-Safe Template)

Both standalone HTML files include a clearly commented `window.__FIREBASE_CONFIG__` block right at the top of `<head>`:

```js
window.__FIREBASE_CONFIG__ = {
  enabled: true,
  mode: "firestore", // "firestore" | "rtdb"
  apiKey: "DEMO_API_KEY",
  authDomain: "demo-shwapno.firebaseapp.com",
  databaseURL: "https://demo-shwapno-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "demo-shwapno",
  storageBucket: "demo-shwapno.appspot.com",
  messagingSenderId: "000000000000",
  appId: "1:000000000000:web:demo000000000000",
  collectionPrefix: "shwapno_v1"
};
```

- **Demo placeholders (`DEMO_API_KEY` / `demo-...`):** Runs 100% offline with `localStorage` + embedded demo data — **0 network calls, 0 console errors**.
- **Real Firebase Web App config:** Automatically activates live **Firestore REST** or **Realtime Database REST** sync, auto-seeds empty collections, and syncs catalog, orders, reviews, announcements, and careers between User Panel and Admin Panel.

---

## Project Structure

```text
├── User-Panel/
│   └── Shwapno-User-Panel.html    # Standalone offline User Storefront
├── Admin-Panel/
│   └── Shwapno-Admin-Panel.html   # Standalone offline Admin & POS Console
├── public/images/real/            # 126 real product, banner, brand & logo assets
├── scripts/
│   ├── build-standalone.mjs       # Compiles Tailwind + esbuild single-file exports
│   └── fetch-real-images.mjs      # Helper script used for base real imagery
└── src/
    ├── app/                       # Next.js App Router pages (/, /categories, /deals, /help, /product/[id], /admin)
    ├── components/                # StorefrontApp, AdminApp, ProductCard, Cart/Wishlist/Checkout/Tracking/Chatbot
    ├── lib/                       # types, i18n, seedData (115 products), imageAssets, firebaseSync, chatbotEngine
    └── standalone/                # React entry points for offline HTML builds
```

---

## Pushing to GitHub

```bash
git init
git add .
git commit -m "Initial commit: Shwapno supermarket e-commerce suite"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

---

## Notes

- This project is a **demo / portfolio supermarket e-commerce implementation** using sample pricing, demo credentials, and offline-safe Firebase placeholders. Brand names, logos, and product photography belong to their respective owners.
- Verified with `tsc --noEmit` (**0 errors**), `next build` (**all 8 routes clean**), and Chrome `file://` QA (**0 JS errors, 0 failed network requests, 0 broken images**).
