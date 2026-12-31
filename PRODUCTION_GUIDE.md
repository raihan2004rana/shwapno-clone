# Real Production Deployment Guide

This project's **frontend, UI/UX, POS workflows, and offline standalone exports** are ready for demos, portfolios, client presentations, and small MVPs out of the box.

However, if you want to take this project into a **real commercial business** handling real money, thousands of customers, and sensitive orders, the following **6 backend & security upgrades** are required because the repository currently runs in **client-side demo mode**.

---

## Required Upgrades Summary

| Area | Current (Demo Mode) | Required for Real Production |
| :--- | :--- | :--- |
| **Database** | `localStorage` + seed data (optional client-side Firebase REST template) | Real **Firebase Firestore (with Security Rules)** / **Supabase (PostgreSQL)** / **MongoDB** |
| **Admin Auth & Security** | Client-side demo array (`admin@shwapno-demo.com` / `admin123`, PIN `2026`) | Server-side Auth (**Firebase Auth / NextAuth / Supabase Auth** + hashed passwords + RBAC) |
| **Customer Sign-in** | Local demo phone / Google label | Real **SMS OTP Gateway** (e.g., Greenweb / BulkSMSBD / Twilio) + real Google OAuth |
| **Payments** | Demo `paid` / `unpaid` status toggle | Real **SSLCommerz / bKash PGW / Nagad API** with server-side webhook verification |
| **Image Hosting** | `public/images/real/` (and ~16 MB base64 embedded inside standalone HTML) | **Cloudinary / AWS S3 / Firebase Storage** + `next/image` optimization & CDN caching |
| **Brand & Assets** | Shwapno demo clone name, logo & product imagery | **Your own registered brand name, logo, domain, and own/licensed product photography** |

---

## Detailed Checklist

### 1. Real Database & Server API
- Replace `localStorage` persistence with a real transactional database (PostgreSQL via **Supabase / Prisma**, **MongoDB**, or **Firebase Firestore** with strict Security Rules).
- Validate stock quantities, coupon rules, VAT, delivery fees, and order totals **on the server** so clients cannot manipulate prices or discounts.
- Add automated daily database backups and error monitoring (e.g., Sentry).

### 2. Server-Side Admin Authentication & RBAC
- Remove hardcoded demo credentials (`admin123`, `manager123`, PIN `2026`) from client-side code (`src/components/AdminApp.tsx`).
- Use **NextAuth / Auth.js**, **Supabase Auth**, **Clerk**, or **Firebase Auth** with `bcrypt`/`argon2` password hashing and `HttpOnly` secure cookies.
- Enforce role-based access control (**RBAC**) on every API route (`Super Admin`, `Store Manager`, `Cashier`, `Rider`).
- Rate-limit login attempts on the server and enable 2FA for Super Admin accounts.

### 3. Customer Sign-In & Notifications
- Wire up real **SMS OTP** verification for Bangladesh (`+880`) phone login using a local gateway (e.g., Greenweb, BulkSMSBD, SSL Wireless).
- Configure real **Google OAuth** credentials for one-click sign-in.
- Send transactional SMS/email updates on order placement, rider dispatch, delivery confirmation, and refunds.

### 4. Payment Gateway Integration
- Integrate official merchant APIs: **SSLCommerz**, **bKash Tokenized Checkout (PGW)**, and **Nagad**.
- Never mark an order `paid` from the browser alone — always verify payment transactions via **server-side webhook / IPN callback** and store gateway transaction IDs.
- Implement proper refund API handling and idempotency keys to avoid double charging.

### 5. Image Hosting & Performance
- Upload product/banner assets to **Cloudinary**, **AWS S3 + CloudFront**, or **Firebase Storage**.
- Replace raw `<img>` tags with Next.js `<Image />` (or CDN-transformed WebP/AVIF URLs) for fast mobile load times.
- Note: The standalone `.html` files embed ~195 assets as base64 for zero-server offline viewing; use the **Next.js app** (not the standalone HTML exports) for real web production hosting.

### 6. Legal, Brand & Assets
- Replace the **Shwapno** name, logo, hotline (`16469`), outlet list, and demo brand/product photography with your own company branding, legal policies (Privacy Policy, Terms, Return Policy), and licensed imagery before any commercial launch.

---

## Recommended Deployment Stack

- **Frontend / Full-Stack Hosting:** Vercel / AWS Amplify / Docker on VPS
- **Database + Auth + Storage:** Supabase (PostgreSQL + Auth + Storage) *or* Firebase (Firestore + Auth + Storage)
- **Payments (Bangladesh):** SSLCommerz + bKash PGW + Nagad
- **SMS OTP:** SSL Wireless / BulkSMSBD / Greenweb
- **Monitoring:** Sentry + Vercel Analytics / Google Analytics

## Pre-Launch Security Quick Check

- [ ] Remove all demo passwords, PINs, and quick-fill buttons from production builds
- [ ] Add `.env.local` secrets on the server (never commit API keys or service-role secrets to GitHub)
- [ ] Enable HTTPS + strict CORS + CSRF protection + security headers (CSP, HSTS)
- [ ] Enforce server-side price, coupon, loyalty point, and stock validation
- [ ] Verify payment webhooks cryptographically
- [ ] Replace demo brand name, logos, and product images with owned/licensed assets
