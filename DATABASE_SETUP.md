# Al Aziz Restaurant — Supabase Database Setup

This guide explains how the database for **Al Aziz Restaurant Sahiwal** is set up and how to connect your GitHub repository to Supabase (locally or on a host like Vercel).

> **Never commit `.env.local` or real secret keys (`service_role`, `sbp_` tokens) into GitHub.** GitHub holds your code; Supabase holds your database; Vercel/hosting stores the secret environment variables.

---

## 1. Current live Al Aziz database (already built & running)

Al Aziz's database is live on Supabase project **`svnbkrosubdjwamhvklp`**, isolated in its own PostgreSQL schema **`al_aziz`** so it never touches the POS application's `public.*` tables or `evidence` storage bucket.

What is inside `al_aziz` right now (verified):
- **10 tables**, all protected by **Row Level Security (RLS)**:
  `profiles`, `menu_categories`, `menu_items`, `menu_item_prices`, `menu_item_options`, `restaurant_settings`, `orders`, `order_items`, `order_rate_limits`, `admin_audit_logs`.
- **Complete verified menu:** **9 categories**, **68 real dishes**, **101 portion prices** (Half/Full only on real Half/Full dishes, Single on Single-only dishes — no invented prices).
- **Server-side order RPC:** `al_aziz.create_order` (callable only via the service-role backend API `/api/orders`, never directly by anonymous browsers), plus `service_role` grants.
- **3 storage buckets:** `menu-images`, `restaurant-gallery`, `brand-assets` (5 MB image uploads, public read, admin-only writes).
- **Restaurant settings:** WhatsApp `923196526413`, phone `+92 319 6526413` / `+92 302 6999154`, address `Near Royal Crystal Marquee, Multan Road, Sahiwal`, hours `12:00 PM – 12:00 AM` daily, delivery enabled with fee confirmed on WhatsApp (`delivery_fee_pkr = NULL`).
- **Admin & staff accounts:** created in Supabase Auth with matching `al_aziz.profiles` rows (`admin` and `staff` roles). Their passwords are stored locally in `.env.local` (`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `STAFF_EMAIL`, `STAFF_PASSWORD`) — never on GitHub.

---

## 2. Connecting your GitHub repo to this database (local `.env.local`)

On your computer:

1. Clone your repository:
   ```bash
   git clone https://github.com/shahzaib106-web/Al-Aziz-Sahiwal.git
   cd Al-Aziz-Sahiwal
   npm install
   cp .env.example .env.local
   ```
2. Open Supabase Dashboard → your project → **Project Settings → API (Data API)** and copy:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` / `public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key (click Reveal — **keep secret**) → `SUPABASE_SERVICE_ROLE_KEY`
3. In `.env.local`, set **`NEXT_PUBLIC_SUPABASE_DB_SCHEMA=al_aziz`** (important on the shared project so queries use `al_aziz` and not POS `public`), and `NEXT_PUBLIC_WHATSAPP_NUMBER=923196526413`.
4. Run `npm run dev` and open `http://localhost:3000`. Staff login is at `/login`.

---

## 3. Connecting on Vercel / hosting after deploying from GitHub

In Vercel → your project → **Settings → Environment Variables**, add (Production + Preview):

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase Project URL (`https://svnbkrosubdjwamhvklp.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase `anon` public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase `service_role` secret key (server only — never prefix with `NEXT_PUBLIC_`) |
| `NEXT_PUBLIC_SUPABASE_DB_SCHEMA` | `al_aziz` |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | `923196526413` |
| `NEXT_PUBLIC_SITE_URL` | Your deployed website URL (e.g. `https://your-app.vercel.app`) |

Optional (only needed to run automated tests against live Supabase): `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `STAFF_EMAIL`, `STAFF_PASSWORD`.

> **About `sbp_...` Supabase tokens:** `sbp_` is a **Supabase Management API / CLI** token (used by tools like `supabase` CLI when `SUPABASE_ACCESS_TOKEN` is set), **not** the website's runtime API key. The website does **not** read `sbp_` tokens — it uses `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` above. Never commit an `sbp_` token into repository files.

---

## 4. Setting up the database from scratch on another Supabase project

You only need this if you want to move Al Aziz onto a **different/new** Supabase project later (the current `al_aziz` database is already set up).

### Option A — Shared project where `public` belongs to another app (use schema `al_aziz`)
1. Open Supabase Dashboard → **SQL Editor → New query**.
2. Paste the entire contents of **`supabase/setup-al_aziz.sql`** (included in this repo) and click **Run**. This script creates everything only inside schema `al_aziz` and refuses to touch `public.*`.
3. Go to **Project Settings → Data API → Exposed schemas** and add **`al_aziz`** (click Save).
4. In `.env.local` (or your hosting environment variables), set `NEXT_PUBLIC_SUPABASE_DB_SCHEMA=al_aziz` plus the URL/anon/service keys, then create your admin account:
   ```bash
   node scripts/bootstrap-admin.mjs --email you@yourdomain.com --password 'YourStrongPassword!123' --name "Al Aziz Owner" --role admin
   ```

### Option B — Brand-new dedicated Supabase project (use default `public` schema)
1. Create a new project in your Supabase account (Dashboard → **New Project**; note Supabase free organizations have a small project limit).
2. In **SQL Editor**, run these four files from `supabase/migrations/` in order:
   - `0001_initial_schema.sql`
   - `0002_rls_policies.sql`
   - `0003_storage_buckets.sql`
   - `0004_seed_menu.sql` (seeds all 9 categories, 68 dishes, 101 prices, and WhatsApp settings — safe to re-run, uses `on conflict do nothing`)
3. Set `.env.local` / Vercel variables with the new project's URL and keys, and `NEXT_PUBLIC_SUPABASE_DB_SCHEMA=public` (or leave blank — `public` is the default).
4. Create your admin account using `scripts/bootstrap-admin.mjs` (command in Option A above).

### Local menu images
Menu items reference local dish images in `public/images/dishes/*.webp` (included in this GitHub repo), so all 68 dishes display immediately without needing any extra image uploads. You can also upload custom photos later from `/admin/menu` into the `menu-images` bucket.
