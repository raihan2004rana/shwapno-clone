# Shwapno — Supermarket & Grocery E-Commerce Suite

**Live Demo:** [https://shwapno-clone-nu.vercel.app/](https://shwapno-clone-nu.vercel.app/)  
**Admin & POS Panel:** [https://shwapno-clone-nu.vercel.app/admin](https://shwapno-clone-nu.vercel.app/admin)

A complete, production-grade **Shwapno-inspired Bangladeshi Supermarket & Grocery E-Commerce** system built with **Next.js 14 (App Router) + TypeScript + Tailwind CSS**, plus **two standalone, single-file, offline-ready HTML exports** bundled with all CSS, JS, and **195 real product photos, banners, SVGs, and brand logos**.

---

## Highlights & Quick Start

| Mode | How to Run | Notes |
| :--- | :--- | :--- |
| **Live Web App (Vercel)** | [shwapno-clone-nu.vercel.app](https://shwapno-clone-nu.vercel.app/) | Next.js 14 production deployment (Storefront + `/admin`) |
| **Offline User Storefront** | Double-click [`User-Panel/Shwapno-User-Panel.html`](User-Panel/Shwapno-User-Panel.html) | Works via `file://` with zero server & zero broken images |
| **Offline Admin & POS Panel** | Double-click [`Admin-Panel/Shwapno-Admin-Panel.html`](Admin-Panel/Shwapno-Admin-Panel.html) | Shwapno-branded Admin CRUD + POS Pro + Security Login Gate |
| **Next.js Dev / Prod App** | `npm install && npm run dev` | Storefront at `http://localhost:3000` (or `-p 3001`), Admin at `/admin` |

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

- **Top Red Header & White Sub-Nav:** Official **স্বপ্ন** logo & favicon, **pin-drop Delivery Location popover** (OpenStreetMap public tiles, draggable Shwapno pin, GPS/Nominatim search, zero API key required), live autocomplete search with **Voice Search (EN / বাংলা)**, unclipped `Download App Now` banner, **EN / বাংলা** toggle, **My Bazar Hub** button, Wishlist counter, official-style **`Sign in / Sign up` popup modal** with circular `logo_circle-login.svg` seal, and 3-level cascading **`☰ SHOP BY CATEGORY`** mega-menu.
- **Complete Homepage & Navigation:**
  - 7-slide pure-artwork main hero carousel (`main-hero1`..`main-hero7`)
  - 37 scrollable quick-category tiles + unified `QuickCategoryView` with sticky 4-card filter sidebar
  - 36 official category hero banners, 10 homepage promotional banners, sawtooth red **`৳OFF`** ribbon badges (`clip-path`), and low-stock urgency pills (*"Only X left!"*)
  - **Recently Viewed Products** row, startup promo popup carousel (`popup1`, `popup2`), coverage card linking to **`Our Outlets`**
- **Dedicated Pages:**
  - **`OUR OUTLETS`:** **1,068 outlets across 64 districts**, cascading District/Thana filters, zero-API-key SVG Bangladesh map with smooth district zoom + `z=17` Google Maps embed
  - **`CAMPAIGN DETAILS`:** Full Super Saver Monthly Bazar (`SAVE8` / `SAVE10`) & Shop More Save More (`HYPER25` / `VIBE50` / `BLAST75` / `BOOM100`) bilingual voucher pages with copyable codes and T&Cs
  - **`GREAT DEALS`**, **`WINTER ESSENTIALS`**, **`UNILEVER-STOCK & SAVE`**, **`BUY & SAVE MORE`**, **`OUR BRANDS` (29 logos)**, **`WOMEN'S CORNER`**
  - **Full-Page Product Details (`ProductDetailView`):** gallery zoom, variants, specs, fresh batch/expiry chip, **+ Save to Bazar List**, **Verified Buyer** reviews & review submission form, Similar Products, and Frequently Bought Together
- **Shopping Hub, Privacy & AI Chatbot:**
  - **My Bazar Hub (`BazarListDrawer`):** Custom **Monthly Bazar Lists** (create, save cart as list, 1-click **Add All**), **Order History & 1-Click Buy Again (Reorder)**, **Loyalty Points Rewards**, and **Saved Delivery Addresses**
  - **Cart Drawer:** dynamic free-delivery progress bar, coupon application, *"Frequently Bought Together"* add-ons, **Save as List** shortcut, and VAT calculation
  - **Checkout & Tracking:** saved address quick-pick chips, **Loyalty Points Redeem** toggle + earn preview, guest-isolated orders (`shwapno_guest_session_v1`), 5-step order timeline, assigned **Delivery Rider** card, and **Print / Save PDF Invoice**
  - **Animated Bird Mascot Help Chatbot:** bobbing red bird mascot launcher supporting **English, বাংলা, and Banglish** (`under 200`, `chal er dam koto`, `best rated`, coupons, delivery FAQ, outlets)
- **PWA Support:** Installable web app (`public/manifest.json` + `public/sw.js`, `#EE1C25` theme color)

---

## Admin & POS Dashboard (Shwapno Branded)

| Role | Email | Password | Security PIN |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@shwapno-demo.com` | `admin123` | `2026` |
| **Store Manager** | `manager@shwapno-demo.com` | `manager123` | `1122` |

- **Official Shwapno Branding:** Crisp executive `#111827` dark sidebar with solid `#EE1C25` logo strip (`shwapno_logo.png`), circular `logo_circle-login.svg` Login Gate seal, Session Lock overlay, Top Bar avatar, and Shwapno-accented KPI cards & charts
- **Security Controls:** Quick-fill demo credentials, 5-minute inactivity auto-lock (with PIN unlock & manual Lock button), 5-attempt / 60-second brute-force lockout, and Audit Trail
- **Executive Dashboard & Analytics:** Date range filter (`Today / 7D / 30D / All`), **Total Revenue**, **Est. Net Profit & Margin %**, **Expiring ≤ 7d** alert KPI, 7-day Revenue chart (`#EE1C25` → `#FF6B6B`), Top Categories, and Low Stock queue
- **POS Pro Terminal:** **Barcode / SKU Quick Scan** (`Enter` adds immediately), **Hold / Resume Bill** (multiple waiting customer carts), **VAT toggle**, Cash/Card/bKash/Nagad/Rocket payments, quick cash presets (`Exact`, `৳500`, `৳1000`, `৳2000`), change calculator, and printable receipt
- **Product Master CRUD:** Add/edit/delete across **115+ products**, **Export CSV**, **Bulk Price / Stock Update Modal** (category-wise `%` price / stock delta), **Cost Price / Batch No / Expiry Date** fields, **`-1 Dmg`** write-off, and offline Canvas-compressed image upload
- **Expiry & Batches Tab:** Expired / ≤ 7 Days / 8–30 Days filter, **`-15% Clearance`** shortcut, **`Write Off -1`**, and damaged stock counter
- **Riders & Dispatch Tab:** Rider CRUD (Bike/Cycle/Van), status (`available/busy/offline`), active dispatch queue, and **COD Hand Cash Settlement**
- **Live Orders & Customers:** **Export CSV**, inline **Assign Rider** dropdown, **Print Clean PDF Invoice**, **Partial/Full Refund** logging, CRM tiers, and loyalty points adjustments
- **Settings & Backup Tab:** Editable Store Name, Hotline, Free Delivery Minimum, Standard Delivery Fee, VAT %, Points per ৳100, Point Value, Flash Sale toggle, plus **1-Click Full JSON Backup Download / Restore** & Factory Reset
- **Marketing, Reviews & Careers:** Banners, Categories, Announcements, Coupons broadcaster, Reviews Moderation, and Careers & Applicants manager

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
├── public/
│   ├── manifest.json              # PWA Web App Manifest
│   ├── sw.js                      # PWA Service Worker
│   └── images/real/               # 195 real product, banner, brand, SVG & logo assets
├── scripts/
│   ├── build-standalone.mjs       # Compiles Tailwind + esbuild single-file exports (incl. SVG)
│   └── fetch-real-images.mjs      # Helper script used for base real imagery
└── src/
    ├── app/                       # Next.js App Router pages (/, /categories, /deals, /help, /product/[id], /admin)
    ├── components/                # StorefrontApp, AdminApp, AdminExtraTabs, BazarListDrawer,
    │                              # CampaignDetailsView, DeliveryLocationModal, OutletsPageView,
    │                              # ProductDetailView, QuickCategoryView, ChatbotWidget, Modals/Drawers
    ├── lib/                       # types, i18n, seedData, adminUtils, imageAssets, outletsData,
    │                              # firebaseSync, chatbotEngine
    └── standalone/                # React entry points for offline HTML builds
```

---

## Production Readiness (Before Commercial Launch)

This project is ready out of the box for **portfolios, demos, prototypes, and client presentations**.  
If you want to launch a **real business** with real money and thousands of customers, apply these **6 backend & security upgrades** (full checklist in [`PRODUCTION_GUIDE.md`](PRODUCTION_GUIDE.md)):

| Area | Current (Demo Mode) | Required for Real Production |
| :--- | :--- | :--- |
| **Database** | `localStorage` + seed data (optional Firebase template) | Real **Firebase Firestore (with Rules)** / **Supabase (PostgreSQL)** / **MongoDB** |
| **Admin Auth & Security** | Client-side demo array (`admin123`, PIN `2026`) | Server-side Auth (**Firebase Auth / NextAuth / Supabase Auth** + hashed passwords + RBAC) |
| **Customer Sign-in** | Local demo phone/Google label | Real **SMS OTP Gateway** (e.g., Greenweb / BulkSMSBD) + real Google OAuth |
| **Payments** | Demo `paid`/`unpaid` status toggle | Real **SSLCommerz / bKash PGW / Nagad API** with server-side webhook verify |
| **Image Hosting** | `public/images/real/` (and ~16 MB base64 in HTML exports) | **Cloudinary / AWS S3 / Firebase Storage** + `next/image` optimization |
| **Brand & Assets** | Shwapno demo clone assets | **Your own brand name, logo, and own/licensed product photos** |

---

## Notes

- This project is a **demo / portfolio supermarket e-commerce implementation** using sample pricing, demo credentials, and offline-safe Firebase placeholders. Brand names, logos, and product photography belong to their respective owners.
- Verified with `tsc --noEmit` (**0 errors**), `next build` (**all 8 routes clean**), and standalone HTML export builds (**195 assets embedded**).
