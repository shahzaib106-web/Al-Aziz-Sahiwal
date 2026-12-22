# Al Aziz Restaurant Sahiwal — Website & Management Platform

**Bilingual brand name:** `العزیز ریسٹورنٹ ساہیوال` (`Al Aziz Restaurant Sahiwal`)  
**Story line:** *From Burewala to Sahiwal.* (`بوریوالہ اور چیچہ وطنی کی کامیابی کے بعد پہلی بار آپ کے شہر ساہیوال میں`)  
**Tagline:** `لذت، نفاست اور معیار کے ساتھ`

A complete, production-grade restaurant website and role-protected management platform for Al Aziz Restaurant Sahiwal, built with Next.js 15 App Router, strict TypeScript, Tailwind CSS, Material UI (where appropriate), Framer Motion, Supabase (Postgres RLS, RPC, Auth, Storage), Zustand persisted cart, React Hook Form + Zod validation, and Vitest + Playwright test suites (24 scenarios total).

---

## Table of Contents
1. [Quick Start (Local Run)](#1-quick-start-local-run)
2. [Brand, Honesty & Design Rules](#2-brand-honesty--design-rules)
3. [Pages, Roles & Security Model](#3-pages-roles--security-model)
4. [Environment Variables](#4-environment-variables)
5. [Supabase Setup — Path A: Fresh Dedicated Project (`public`)](#5-supabase-setup--path-a-fresh-dedicated-project-public)
6. [Supabase Setup — Path B: Shared Project Isolated in `al_aziz`](#6-supabase-setup--path-b-shared-project-isolated-in-al_aziz)
7. [Admin & Staff Bootstrap (No Auth Triggers)](#7-admin--staff-bootstrap-no-auth-triggers)
8. [Storage Buckets & RLS](#8-storage-buckets--rls)
9. [Ordering Flow, Prices & WhatsApp Format](#9-ordering-flow-prices--whatsapp-format)
10. [Optional `notify-new-order` Edge Function (DON'T deploy on shared POS project)](#10-optional-notify-new-order-edge-function-dont-deploy-on-shared-pos-project)
11. [Deploying to Vercel](#11-deploying-to-vercel)
12. [Testing & Quality Checks (24 Scenarios)](#12-testing--quality-checks-24-scenarios)
13. [Repository Structure & Image Credits](#13-repository-structure--image-credits)

---

## 1. Quick Start (Local Run)

**Prerequisites:** Node.js 20+, npm, and a Supabase project (either a dedicated project using `public`, or an existing shared project isolated in its own schema `al_aziz`).

```bash
# 1. Install dependencies (exact lockfile respected)
npm install

# 2. Create your local env file (never commit .env.local — it is gitignored)
cp .env.example .env.local

# 3. Apply Supabase migrations + seed data (see Sections 5 or 6 below for your project type)

# 4. Bootstrap at least one admin account in Supabase Auth + <schema>.profiles (Section 7)

# 5. Run the dev server (port 3000)
npm run dev

# Or run the production build + production server
npm run build
npx next start -H 0.0.0.0 -p 3000
```

Open:
- Website: `http://localhost:3000` (also `/menu`, `/about`, `/visit`, `/checkout`)
- Staff/Admin sign-in: `http://localhost:3000/login` (outside the public `(site)` header/cart layout and outside `/admin`)
- Admin dashboard: `http://localhost:3000/admin` (requires a session whose `profiles.role` in the configured schema is `admin` or `staff`)

---

## 2. Brand, Honesty & Design Rules

These are enforced by design and verified by automated tests (`S01`, `S09`, `S12`, `S20`).

### Brand lockup
- **Header, footer, login card, and admin sidebar show ONLY the Urdu calligraphy logo** at `/brand/al-aziz-urdu-logo.webp` (`alt="العزیز ریسٹورنٹ ساہیوال"`, byte-identical to the supplied reference logo).
- **Never** put the English words *"Al Aziz Restaurant"* next to the logo as an English wordmark. English `Al Aziz Restaurant Sahiwal` is allowed **only** in body copy and SEO metadata/structured data — in fact the footer text itself keeps logo-only Urdu branding and shows only the permitted plain-text social mention `Al Aziz Hotel` (no invented social-media URLs).
- Urdu text uses `.font-urdu` (`Noto Nastaliq Urdu`) with `dir="rtl"` and `lang="ur"`.
- **Palette:** brand red `#d9141d`, deep reds `#7c070d` / `#3b0306`, accent yellow `#ffd60a`, warm cream `#fff8ee`, WhatsApp green `#25d366`.
- **Typography:** self-hosted variable fonts in `public/fonts/` (`Manrope` for UI/sans, `Fraunces` for editorial serif display, `Noto Nastaliq Urdu` for Urdu calligraphy/body). Their `@font-face` rules are inlined at the top of `src/app/globals.css` so fonts never depend on external `<link>` stylesheets (and sandboxed offline previews render Urdu correctly).

### Honest menu & pricing (never invented)
Reference data (`src/data/seed-menu.json` and seed migration `supabase/migrations/0004_seed_menu.sql` / `supabase/seed.sql`):
- **9 categories**, **68 dishes**, **101 portion price rows**, **6 featured dishes**.
- Exactly **33 Half/Full dishes** (`33` Half prices + `33` Full prices = `66` price rows) and **35 Single-only dishes** (`35` Single price rows).
- `Half` and `Full` appear **only** on dishes where the reference has both; Single-only dishes offer **Single** only — we **never invent a Half or Full portion** or fake a second price. Admin can disable a portion's availability (`is_available`) on a real price row; customers only see enabled prices and the dialog defaults to an available real price.
- Price range in menu (`Rs 70` Regular Drink to `Rs 4300` Mutton Raan; structured data `priceRange: "Rs 70 – Rs 4300"`).
- **Delivery fee starts as `null`** — UI shows `"Confirmed on WhatsApp"`, WhatsApp text shows `Delivery Charges: To be confirmed on WhatsApp`. Minimum order is `0`. No fake delivery fee, no fake ratings, no fake reviews/testimonials.

### Verified restaurant facts
| Fact | Value |
| --- | --- |
| Urdu name | `العزیز ریسٹورنٹ ساہیوال` |
| Callout ribbon | `مشہور دیسی مرغ والے` |
| Primary phone / tel link | `0319-6526413` → `tel:+923196526413` |
| Secondary phone | `0302-6999154` |
| WhatsApp (international digits) | `923196526413` |
| Address | `Near Royal Crystal Marquee, Multan Road, Sahiwal` / `نزد رائل کرسٹل مارکی، ملتان روڈ ساہیوال` |
| Google Maps link | `https://www.google.com/maps/search/?api=1&query=Al+Aziz+Hotel+Multan+Road+Sahiwal` |
| Opening hours | `12 PM – 12 AM` (timezone `Asia/Karachi`) |
| Four perks | `Real desi murgh` · `Family dining hall` · `Home delivery` · `Charcoal & tandoor` |

### Accessibility & responsiveness
- 44px touch targets on key interactive controls (mobile menu toggle, portion selectors, option buttons, admin touch actions).
- Dialogs (`dish-dialog`, cart drawer, admin modals) support **Escape to close**, **focus trapping**, and **focus return** to the trigger element on close.
- `prefers-reduced-motion` respected via Framer Motion + CSS media rules.
- Zero horizontal overflow from **320px**, 375px, 390px, 430px, tablet (768px/1024px) up to 1440px; mobile sticky cart bar never covers the footer (`S24`).

---

## 3. Pages, Roles & Security Model

### Public pages (grouped under `src/app/(site)/` with `SiteHeader`, `SiteFooter`, `CartDrawer` and JSON-LD)
The site uses a clean multi-page navigation system (`Home` `/`, `Menu` `/menu`, `About` `/about`, `Visit Us` `/visit` in header, mobile drawer and footer) instead of putting everything on one homepage:
- `/` — **Focused, compact homepage** (tight section paddings `py-6`–`py-10` and compact cards; does **not** embed the full 68-item menu). Order of sections:
  1. **Hero (`hero-section`, cardless & compact):** 5 real cutout dish images from `src/data/hero-slides.json` floating directly on the cream background with 3D perspective levitation and a soft ground shadow (no card box frame, no caption card overlay) plus 3D tactile buttons (`.btn-3d-*`) and 3D raised/tilting cards (`.card-3d`, `.card-3d-tilt` on desktop hover) cycling automatically every **5.5s** (`AUTO_SLIDE_MS`) with soft drop-shadow. Controls below are just `hero-prev`/`hero-next` and textless dots (`hero-dot-0`…`hero-dot-4`). Left side has Urdu tagline, compact `h1`, `hero-order-online` (`/menu`) and `hero-call-now` (`tel:+923196526413...`).
  2. **Browse by Category (`#menu-categories` / `menu-categories-section`):** compact 3×3 category grid (`home-category-<slug>` → `/menu?category=<slug>`, round thumbnail + name + Urdu + count on `sm:` up) + `home-full-menu-cta` (`Full Menu (68)` → `/menu`).
  3. **Signature Favourites (`#signature-dishes`):** 6 featured compact `DishCard` items (`article[data-dish-name]`, shorter `aspect-[16/9]` image on `sm:`+, single-line price label + `open-dish-*` button, horizontal compact row layout on small screens below `sm:`) + `signatures-full-menu-cta` (`/menu`). The same compact `DishCard` also makes `/menu` grid cards compact.
  4. **How to Order Online (`#order-online`, `OnlineOrderingSection compact`):** 3 compact horizontal step cards explaining pick portions → save order with `AZ` reference → confirm on WhatsApp, plus a small `Start Your Order` button (`/menu`).
  5. **Pictorial (`#pictorial-gallery` / `data-testid="pictorial-section"`, `src/components/home/pictorial-section.tsx`):** buttonless continuous auto-sliding 3D photo marquee styled after `TestimonialCarousel` (`pictorial-marquee-track` CSS loop, duplicated slides with `aria-hidden` on the second track group, pauses on hover and respects reduced motion, edge fade mask on an `overflow-hidden` viewport). Shows 12 local non-menu photos in `public/images/pictorial/*.webp` — families and friends dining together, warm restaurant interiors, and kitchen craft (karahi flames, charcoal BBQ skewers, tandoor naan, chefs at work) — **no `/images/dishes/` menu dish cards and zero `<button>` or `<a>` links** inside `#pictorial-gallery`. Kept separate from `/about`'s `#gallery` so Home still has 0 `#gallery`.
  6. **Location & Contact (`#location`):** compact red block with building photo, Multan Road address, phones, hours, Google Maps directions and WhatsApp link (same compact `LocationContactSection` also on `/visit`).
  7. **Testimonials (`#testimonials` / `data-testid="testimonial-section"`, `src/components/home/testimonial-carousel.tsx`):** placed right after Location — **auto-scrolling carousel with ZERO buttons or links inside the section** (no arrows, no dot buttons; CSS marquee `.testimonial-marquee-track` loops 6 cards seamlessly, pauses on hover, static under `prefers-reduced-motion`, edge-fade mask, 3D cards `.card-3d` with star icons, sample starter quotes until real guest quotes are supplied; excluded from JSON-LD).
  - A small **floating WhatsApp button** (`data-testid="floating-whatsapp-button"`, `src/components/layout/floating-whatsapp.tsx`) is mounted in `(site)/layout.tsx` — fixed bottom-right, links to WhatsApp `923196526413` on explicit click only, hides while cart drawer is open and moves above the mobile cart bar when cart has items.
- UX/UI polish pass: every public page has a single `<h1>` (`SectionHeading as="h1"`), Nastaliq Urdu line-height locked via `body .font-urdu` (never squashed by responsive font sizes, left-aligned consistently on left-aligned cards/sections), **Sticky mobile category filter bar** below the 73px header on `/menu`, dish dialog has a **sticky bottom Total Price + Add to Cart bar** (always visible on mobile without scrolling), floating WhatsApp bubble & mobile cart bar hidden on `/checkout` (and WhatsApp bubble hidden on `/menu`) so Order buttons and form inputs are never covered, 9 distinct category thumbnails (real dish photos per category), 8 varied 3D-framed photos in About `#gallery`.
- `/menu` — **Full 68-dish menu shown under the Menu navigation button**: `MenuExplorer` fetched from Supabase (`getPublicMenu()`, falling back to `src/data/seed-menu.json` **only** when Supabase fetch throws/errors). All 9 categories (68 dishes total), category filter chips (`category-filter-<slug>`) synced to `/menu?category=<slug>` query params, search input (`menu-search-input`), `menu-results-count`, dish cards with explicit portion buttons and `dish-dialog` for portion, quantity (1–50), optional admin-defined options/add-ons, and special instructions.
- `/about` — Our Story (`#our-story` — `From Burewala to Sahiwal.`, Burewala & Chichawatni roots), Why Choose Us (`#why-us` — `Real desi murgh`, `Family dining hall`, etc.), the **8-photo gallery** (`#gallery` with 8 `figure` elements), and CTA links to `/menu` and `/visit`.
- `/visit` — Location, hours & contact (`#location` — Multan Road Sahiwal address, hours, Google Maps link, direct phone and WhatsApp links to `923196526413`; `A red-carpet welcome on Multan Road.`) and the guest WhatsApp review composer (`#reviews` / `ReviewsSection`, kept on `/visit` so Home stays compact and Testimonials on Home is pure auto-carousel without buttons).
- `/checkout` — Order-type selector (Home Delivery when delivery is enabled in settings, Takeaway, Dine In), name, Pakistani phone, delivery-only fields (`deliveryAddress` ≥ 8 chars required only for delivery, area, delivery instructions), order notes. Saves order FIRST to Postgres (`/api/orders` → `create_order` RPC), shows `order-confirmation` with reference `AZ-XXXXXX` and the manual **`Send Order on WhatsApp`** button.

Other public routes:
- `/login` — Supabase Auth email/password login (**outside `/admin` layout**). Verifies the user has a `profiles` row with role `admin` or `staff` in the restaurant's configured schema; otherwise signs them back out with a clear explanation rather than looping.
- `/api/menu` (`GET`) — JSON public menu `{ categories, items, settings, counts }` from Supabase schema (`public` or `al_aziz`).
- `/api/orders` (`POST`) — Zod `createOrderApiSchema` validation (client-submitted price fields are stripped/ignored!), IP rate limiting, calls service-role RPC `create_order` (`p_customer`, `p_items` including `option_ids`, `p_client_ip`), returns `201` with `{ order, whatsappMessage, whatsappUrl }` or non-2xx error with **cart unchanged and WhatsApp never opened**.
- `/api/upload` (`POST`) — Admin-only image upload (`403` if not an authenticated admin; `400` invalid multipart/bytes/oversize; `201` success with `{ imagePath, path, publicUrl }`).
- `/sitemap.xml`, `/robots.txt`, custom `error.tsx` and `not-found.tsx`.

### Admin & staff roles
Roles live in `profiles.role` (`admin` or `staff`) inside the schema configured by `NEXT_PUBLIC_SUPABASE_DB_SCHEMA` (live deployment: `al_aziz`).

**Protection layers:**
1. **Middleware** (`src/middleware.ts` → `src/lib/supabase/middleware.ts`) refreshes Supabase session cookies on non-static requests and redirects unauthenticated visitors on `/admin*` to `/login?next=...` (preserving the original `Host` so `127.0.0.1` users are never bounced to `localhost` and cookies stay on the same origin).
2. **Server layout & page guards** (`src/app/admin/layout.tsx` and individual page files) re-check `getSessionContext()` and `ctx.profile.role` on the server (`force-dynamic` — never cached). Auth users without an `al_aziz`/`public` staff profile get a non-looping "Staff profile required" message.
3. **Server Actions** (`src/features/admin/actions.ts`) call `requireAdmin()` for menu, price, option, category, settings, staff and audit-log-affecting actions.
4. **Database RLS policies & triggers** (`supabase/migrations/0001` and `0002`) are the final authority — even direct PostgREST calls with a staff token cannot bypass them:
   - Staff CAN `SELECT` orders and update permitted operational status fields.
   - Staff CANNOT cancel orders, edit order totals (`total_pkr`) or customer phone, or assign orders arbitrarily — blocked by **`guard_order_staff_update` trigger** (and Cancel is omitted from the staff UI dropdown).
   - Staff CANNOT insert/update/delete `menu_items`, `menu_item_prices`, `menu_item_options`, `menu_categories`, or `restaurant_settings` (RLS requires `is_admin()`), and cannot read other profiles, read `admin_audit_logs`, or change their own `profiles.role` to `admin`.
   - Only `service_role` can call `create_order` (RPC execute privilege revoked from `anon`/`authenticated`), so customers cannot bypass server-side price lookups by calling the RPC from a browser.
   - `admin_audit_logs` are written automatically by PostgreSQL triggers on order status changes and admin edits, readable ONLY by admins via RLS.

| Route | `admin` | `staff` |
| --- | --- | --- |
| `/admin` (Dashboard Overview: live order counts/revenue from saved orders, popular dishes by quantity ordered, recent audit activity) | Allowed | Redirected → `/admin/orders` |
| `/admin/orders` (search/filter orders, open detail modal showing items, `selected_options` & special instructions, update statuses) | All 7 statuses incl. Cancel | Operational statuses only (NO Cancel); self-claim supported |
| `/admin/menu` (dishes CRUD, Single vs Half/Full modes, portion prices & `is_available`, optional options/add-ons CRUD, availability toggle, image upload) | Full access | Redirected → `/admin/orders` (also hidden from sidebar) |
| `/admin/categories` (category CRUD & active toggle, slug validation) | Full access | Redirected → `/admin/orders` |
| `/admin/staff` (lists **only** IDs in `<schema>.profiles`, creates new staff/admin, changes role, removes restaurant access) | Full access | Redirected → `/admin/orders` |
| `/admin/settings` (WhatsApp number, delivery fee / `null` = confirm on WhatsApp, minimum order, delivery enabled, hours/address) | Full access | Redirected → `/admin/orders` |
| `/admin/audit-logs` (last 200 trigger-recorded audit events with actor names and details) | Full access | Redirected → `/admin/orders` |

### Staff management & shared-project safety (`/admin/staff` and actions)
- Lists **only** rows in `<schema>.profiles` — it **never** calls `auth.admin.listUsers()`, so **POS Auth users are never listed**.
- `createStaffAccountAction` creates a brand-new Auth user via Auth Admin API (`email_confirm: true`) and inserts their profile into `<schema>.profiles`. If the profile insert fails, it rolls back by deleting **only the brand-new Auth user it just created**.
- `updateStaffRoleAction` updates `role` only on an existing row of `<schema>.profiles`. The DB trigger **`guard_profile_admin_count`** blocks demoting or deleting the **last remaining admin** (`At least one administrator account must remain`) — even for service-role or SQL edits — on both `UPDATE` and `DELETE`.
- `removeStaffAccessAction` **removes only the row from `<schema>.profiles`** (plus blocks removing your own active session). Removing that row immediately revokes restaurant admin/staff access because RLS helpers `is_admin()` and `is_staff_or_admin()` read `<schema>.profiles`. It **never deletes or modifies `auth.users`** — so a shared Supabase Auth identity belonging to another app is never damaged.

---

## 4. Environment Variables

Copy `.env.example` to `.env.local` (`.gitignore` ignores `.env` and `.env.*` except `.env.example` — `!.env.example`).

| Variable | Required | Scope | Description |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Browser + server | Supabase project URL, e.g. `https://<ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Browser + server | Anon/publishable key. Public menu access and RLS depend on RLS, not key secrecy |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes (for ordering & admin server actions) | **Server only** | Service-role secret used by `createAdminClient()` (calls `create_order` RPC, uploads images server-side, verifies server prices in `create_order`, bootstraps staff). **NEVER** prefix with `NEXT_PUBLIC_` or commit |
| `NEXT_PUBLIC_SUPABASE_DB_SCHEMA` | Recommended (default `public`) | Browser + server | PostgreSQL schema for Supabase clients (`db: { schema }`). Set to `public` on a fresh project; `al_aziz` on the shared project |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Server | Canonical origin for SEO metadata/canonical URLs/sitemap (e.g. `http://localhost:3000` locally, `https://your-domain.vercel.app` on Vercel) |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Optional | Browser + server | Fallback WhatsApp digits (`923196526413` default). Live value comes from `restaurant_settings.whatsapp_number` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | For tests | Test runner only | Login credentials of a real Supabase Auth user whose ID exists in `<schema>.profiles` with role `admin` |
| `STAFF_EMAIL`, `STAFF_PASSWORD` | For tests | Test runner only | Login credentials of a real Supabase Auth user whose ID exists in `<schema>.profiles` with role `staff` |
| `PLAYWRIGHT_BASE_URL` | Optional (test runner) | Playwright | If unset, Playwright's `webServer` runs `npm run start` on port `3100` and tests use `http://127.0.0.1:3100`. If set, tests run against that URL and Playwright does not start its own server |

How `.env` files are loaded:
- `next dev` / `next build` / `next start` load `.env.local` automatically.
- `vitest.integration.config.ts` loads `.env.local` then `.env.test` (`override: false`).
- `playwright.config.ts` loads `.env.local` then `.env.e2e.local` (`override: false`).
- Unit tests (`npm run test:unit`) do not call the network and do not require Supabase credentials.

---

## 5. Supabase Setup — Path A: Fresh Dedicated Project (`public`)

Use this on a **brand-new, dedicated Supabase project** where the restaurant is the only app.

1. Create a project at [supabase.com](https://supabase.com) and open **SQL Editor**.
2. Run the canonical migration files **in this exact order** (they are written for the default `public` schema — do not run them unmodified on a project whose `public` belongs to another app):
   1. `supabase/migrations/0001_initial_schema.sql` — tables (`profiles`, `menu_categories`, `menu_items`, `menu_item_prices`, `menu_item_options`, `restaurant_settings`, `orders`, `order_items`, `admin_audit_logs`, `order_rate_limits`), indexes, helper functions (`is_admin()`, `is_staff_or_admin()`), security-definer `guard_profile_admin_count()`, `guard_order_staff_update()`, audit triggers, and atomic **`create_order` RPC**.
   2. `supabase/migrations/0002_rls_policies.sql` — enables RLS on every restaurant table, grants/revokes table & function privileges (`create_order` executable by `service_role` only; trigger helpers never RPC-callable by anon/auth), and applies all policies (public menu/price/option/settings read; admin-only menu writes; staff/admin order rules).
   3. `supabase/migrations/0003_storage_buckets.sql` — creates the three public buckets (`menu-images`, `restaurant-gallery`, `brand-assets`) and their Storage RLS policies (`public.is_admin()` for writes).
   4. `supabase/migrations/0004_seed_menu.sql` (identical content also available at `supabase/seed.sql` for local Supabase CLI seeding) — seeds **9 categories, 68 dishes, 101 portion prices (6 featured)** with deterministic UUIDs (`on conflict do nothing`) and the settings row (`whatsapp_number = '923196526413'`, `delivery_fee_pkr = NULL`, `minimum_order_pkr = 0`, hours, address).
3. Set `.env.local` with `NEXT_PUBLIC_SUPABASE_DB_SCHEMA=public` (or omit it — `getDbSchema()` defaults to `public`).
4. Bootstrap your first admin account (Section 7). There is **no `on auth.users` trigger** by design — creating Auth users never auto-creates profiles and never touches POS users.

Optional local Supabase CLI flow on a dedicated project (`supabase/config.toml` already configures `port 54321` API, `schemas = ["public"]`, and local auth URLs):
```bash
supabase start
supabase db reset   # applies migrations 0001–0004 (and seed.sql for local dev)
```
Note: `0004` is an explicit numbered migration so cloud SQL Editor / Management API runs get the seed cleanly without needing `supabase db reset`.

---

## 6. Supabase Setup — Path B: Shared Project Isolated in `al_aziz`

> **Quick starter:** For a ready-to-paste single SQL file for schema `al_aziz` and step-by-step instructions for Vercel/GitHub setup, see [`DATABASE_SETUP.md`](DATABASE_SETUP.md) and [`supabase/setup-al_aziz.sql`](supabase/setup-al_aziz.sql).

Use this when Al Aziz shares a Supabase project with another application — **the live deployment in this workspace does exactly this** on Supabase project `svnbkrosubdjwamhvklp`, where **POS runs in `public`** and **Al Aziz lives entirely in schema `al_aziz`**.

### Golden rules of shared-project isolation
- **NEVER** modify, drop, or re-grant POS tables, policies, functions, sequences or indexes in `public.*`.
- **NEVER** touch POS Storage buckets (`evidence`) or their policies.
- **NEVER** modify, delete, promote, or reset passwords of POS Auth users, and **NEVER** create any `auth.users` trigger (a shared `auth.users` table serves POS too).
- Always qualify restaurant SQL objects in `al_aziz` and use `db: { schema: 'al_aziz' }` on clients (`NEXT_PUBLIC_SUPABASE_DB_SCHEMA=al_aziz`).

### Using the built-in safe renderer (`scripts/render-shared-sql.mjs`)
We included `scripts/render-shared-sql.mjs` specifically so `public`-authored migration files can be rendered for `al_aziz` **without manual find-and-replace accidents**.

How it protects `public`:
- Refuses schema name `public`.
- Rewrites **only** an explicit whitelist of our 10 tables (`profiles`, `menu_categories`, `menu_items`, `menu_item_prices`, `menu_item_options`, `restaurant_settings`, `orders`, `order_items`, `admin_audit_logs`, `order_rate_limits`) and 7 functions (`is_admin`, `is_staff_or_admin`, `guard_profile_admin_count`, `guard_order_staff_update`, `set_updated_at`, `write_audit_log`, `create_order`).
- Sets function `search_path` to `<schema>, pg_temp` so `SECURITY DEFINER` helpers (`is_admin()`, `guard_profile_admin_count()`, `create_order`, etc.) resolve `<schema>.profiles` and `<schema>.orders` — **never `public.profiles` or `public.orders`**.
- **Never rewrites** `auth.users` or `storage.*` (Storage bucket names in `0003` are our own three buckets and policy names `al_aziz_*`; `public.is_admin()` in `0003` IS rewritten to `al_aziz.is_admin()`).
- **Fails loudly** if any `public.<identifier>` reference remains after rewriting, or if any SQL mentions POS's `evidence` bucket.
- Prepends `create schema if not exists al_aziz;` and `grant usage on schema al_aziz to anon, authenticated, service_role;`.

Run locally to produce the rendered files (e.g., in `/tmp/al-aziz-sql`):
```bash
mkdir -p /tmp/al-aziz-sql
for f in 0001_initial_schema.sql 0002_rls_policies.sql 0003_storage_buckets.sql 0004_seed_menu.sql; do
  node scripts/render-shared-sql.mjs "supabase/migrations/$f" "/tmp/al-aziz-sql/$f" al_aziz
done
```

Apply them **in order** (`0001` → `0002` → `0003` → `0004`) using:
- **SQL Editor** in Supabase Dashboard (paste each rendered file and click Run), **or**
- Supabase MCP `execute_query` tool on project `svnbkrosubdjwamhvklp` (rendered files — pass them one per migration/query execution), **or**
- a direct Postgres connection string if your network allows `:5432` (sandboxed environments sometimes block direct Postgres; SQL Editor / MCP Management API always work).

> **`service_role` grants on custom schemas (`0002`)**  
> PostgreSQL only exposes a custom schema through PostgREST when both are true: (a) the schema is in PostgREST's exposed schemas list, and (b) roles (`anon`, `authenticated`, and critically **`service_role`**) have `USAGE` on the schema and appropriate table/RPC grants. `render-shared-sql.mjs` adds schema `USAGE` grants, and `0002_rls_policies.sql` includes explicit table grants and `create_order` execution grants for `service_role` (while revoking `create_order` from `anon`/`authenticated`). Keep those grants intact.

### Expose `al_aziz` in PostgREST (Supabase Dashboard)
1. Go to **Project Settings → API → Exposed schemas** (sometimes under **Data API**).
2. Set exposed schemas to **`public, al_aziz`** — **keep `public` listed and first** so the POS app on `public` continues working exactly as before; only add `al_aziz` alongside it.
3. Save changes (and reload PostgREST config/schema cache if prompted; Dashboard Save does this automatically).

### Live deployment status for this workspace
Already applied and verified live on `svnbkrosubdjwamhvklp` schema `al_aziz` (POS `public.*` and `evidence` bucket untouched):
- 9 categories, 68 items, 101 prices (33 Half, 33 Full, 35 Single — 0 options by default), 6 featured, settings row.
- RLS and triggers verified for `anon`, `staff` and `admin` (`npm run test:integration` → `S05–S08`).
- Admin (`ADMIN_EMAIL` in `.env.local`) and staff (`STAFF_EMAIL` in `.env.local`) Auth accounts + `al_aziz.profiles` rows.
- Buckets `menu-images`, `restaurant-gallery`, `brand-assets` live and public, with `al_aziz.is_admin()` storage write policies.

---

## 7. Admin & Staff Bootstrap (No Auth Triggers)

### Why there is NO `on auth.users` trigger
On Supabase, `auth.users` is **shared across the entire project**. Creating a trigger on `auth.users` to auto-insert into a restaurant `profiles` table would also create rows when **POS users** register or could conflict with POS functions. Therefore:

- Bootstrap is **explicit**: first create the Auth user with Supabase's **Auth Admin API** (`supabase.auth.admin.createUser` with `email_confirm: true` — no email inbox confirmation needed), then insert a row into `<schema>.profiles` with that user's UUID and desired `role` (`admin` or `staff`).
- `profiles.id` references `auth.users(id)` with `on delete cascade` — so deleting an Auth user cleanly cascades to their `profiles` row in that schema. Conversely, deleting a `profiles` row (like our **Remove access** action in `/admin/staff`) revokes restaurant access **without touching `auth.users`** at all.
- Remember `guard_profile_admin_count` trigger prevents removing/demoting the **last admin** in `<schema>.profiles`.

### Method A — Turnkey helper script (`scripts/bootstrap-admin.mjs`)
Uses `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `NEXT_PUBLIC_SUPABASE_DB_SCHEMA` from `.env.local`:
```bash
# First admin (role admin)
node scripts/bootstrap-admin.mjs \
  --email owner@alazizsahiwal.pk \
  --password 'YourStrongAdminPassword!123' \
  --name 'Al Aziz Owner' \
  --role admin

# Additional staff member (orders only)
node scripts/bootstrap-admin.mjs \
  --email counter@alazizsahiwal.pk \
  --password 'YourStrongStaffPassword!456' \
  --name 'Counter Staff' \
  --role staff
```
**Safety behavior:** it only calls `auth.admin.createUser` for a **brand-new** email — if the email already exists in `auth.users` it **stops with an error and never edits that user** (protecting POS Auth accounts). It writes `profiles` only in `NEXT_PUBLIC_SUPABASE_DB_SCHEMA` and rolls back its just-created Auth user if the profile insert fails.

### Method B — From your own Node script / dashboard
Dashboard click-path for manual bootstrap:
1. Supabase Dashboard → **Authentication → Users → Add user → Create new user** (enter email + password, enable **Auto Confirm User**).
2. Copy the new user's `id` UUID.
3. In SQL Editor (schema-qualified — NEVER insert into `public.profiles` if that belongs to POS!), run:
```sql
-- On dedicated public-schema project:
insert into public.profiles (id, full_name, role)
values ('PASTE-USER-UUID-HERE', 'Al Aziz Owner', 'admin');

-- OR on shared al_aziz-schema project (live):
insert into al_aziz.profiles (id, full_name, role)
values ('PASTE-USER-UUID-HERE', 'Al Aziz Owner', 'admin');
```

### Method C — From the UI (once one admin exists)
Sign in as an existing admin → go to **`/admin/staff`** (`Admin → Staff & Roles`) → fill full name, email, password (min 8 chars) and role (`Staff` or `Administrator`) → **Create Account**. You can also change roles and remove restaurant access there.

### Local/test credential references
In this workspace's gitignored `.env.local`, the already-bootstrapped live accounts are stored under:
- `ADMIN_EMAIL` / `ADMIN_PASSWORD`
- `STAFF_EMAIL` / `STAFF_PASSWORD`
(Never commit `.env.local` — passwords in that file are for the local live preview/test setup only.)

---

## 8. Storage Buckets & RLS

Created by `supabase/migrations/0003_storage_buckets.sql`:

| Bucket | Visibility | File limits | Who can upload/update/delete |
| --- | --- | --- | --- |
| `menu-images` | Public read (`public = true`) | Max **5 MiB** (`5242880` bytes), MIME `image/jpeg`, `image/png`, `image/webp` | Restaurant `admin` only (`is_admin()` in restaurant schema via policy on `storage.objects`); server route `/api/upload` also enforces admin profile |
| `restaurant-gallery` | Public read | Same 5 MiB & MIME limits | Restaurant `admin` only |
| `brand-assets` | Public read | Same 5 MiB & MIME limits | Restaurant `admin` only |

How RLS policies on `storage.objects` stay safe:
- Every policy (`al_aziz_public_read_restaurant_images` and `al_aziz_admin_*_restaurant_images`) explicitly restricts `bucket_id in ('menu-images', 'restaurant-gallery', 'brand-assets')`. They cannot affect POS's `evidence` bucket or any other bucket in a shared project.
- Write policies also require `is_admin()` — rendered for the restaurant schema by `render-shared-sql.mjs` (`al_aziz.is_admin()` on live; `public.is_admin()` on fresh `public` projects).
- Admin uploads from `/admin/menu` go through `POST /api/upload` on the Next.js server: checks cookie-based Supabase session (`session.profile.role === 'admin'`) → validates **file size ≤ 5 MiB**, allowed MIME type **and file magic bytes** (PNG signature, JPEG SOI, WebP RIFF/WEBP) using `src/lib/validations/upload.ts` (`validateImageBytes`) → uploads via service-role client → stores `menu/<timestamp>-<shortuuid>.<ext>` path on the dish.

---

## 9. Ordering Flow, Prices & WhatsApp Format

### What happens on checkout
1. Customer picks a portion explicitly on a card or inside `dish-dialog` (`Half`/`Full` only where real Half/Full rows exist; `Single` on Single-only items). Can choose optional add-on options added by admin (required option groups block Add to cart until chosen), quantity `1..50` (integer PKR prices only, integer totals — never floats), and free-text special instructions.
2. Cart persists in `localStorage` under key **`al-aziz-cart-v1`** (Zustand `persist`). Keys combine item + portion + sorted option IDs + normalized instructions so lines with different choices don't merge prices wrongly.
3. At checkout, form validates with Zod (`makeCheckoutFormSchema(deliveryEnabled)` / `createOrderApiSchema`): name ≥ 2 chars, Pakistani mobile normalized by `normalizePakistaniPhone` to `03XXXXXXXXX` (11 digits; handles `+92` / `0092` input), `deliveryAddress` ≥ 8 chars required **only** when `orderType === 'delivery'`. Delivery-only fields (`deliveryAddress`, `deliveryArea`, `deliveryInstructions`) are hidden and cleared when switching to Takeaway or Dine In.
4. Browser POSTs to `/api/orders`. The server validates with `createOrderApiSchema` (strips any client-sent `pricePkr`/`unitPricePkr` fields by Zod object stripping — never trusts client totals!), checks in-memory rate limiting, reads settings (`whatsapp_number`, `minimum_order_pkr`, `delivery_fee_pkr`, `delivery_enabled`), and calls Postgres RPC **`create_order`** with the **service-role** client (`createAdminClient()` uses `db: { schema: getDbSchema() }`).
5. Inside a single atomic Postgres transaction, `create_order`:
   - Checks rate limits (`order_rate_limits`: >10/IP and >5/phone per 10 min — server-side rate limit fails before inserting).
   - Validates customer fields (`03XXXXXXXXX` regex `^03[0-9]{9}$` check, delivery address length for delivery).
   - Re-reads every `menu_item_id` from `<schema>.menu_items` (requires `is_available = true`) and the selected `portion` from `<schema>.menu_item_prices` (requires `is_available = true`) — **client prices are never used**!
   - Validates `option_ids` against `<schema>.menu_item_options` rows belonging to that dish with `is_active = true`, sums their `price_delta_pkr`, and checks that every active **required** option group for that dish has at least one chosen option.
   - Enforces `minimum_order_pkr` and computes `delivery_fee_pkr` (`NULL` on delivery when fee is `null` = confirm on WhatsApp; `0` on takeaway/dine-in; fixed fee when configured as a number).
   - Inserts `orders` (`AZ-XXXXXX` reference), `order_items` with **snapshotted** English/Urdu names, portion, unit price (portion price + option deltas), line total, instructions and `selected_options` JSONB — all or nothing (any failure rolls back with **zero** partial rows).
6. **Only on HTTP success** (`201` with `order`, `whatsappMessage`, `whatsappUrl`) does the UI clear the cart and display `order-confirmation` with `order-reference` `AZ-XXXXXX` and the `send-whatsapp-button` link.
7. On **any** failure (validation, RPC rejection, network error, rate limit), the UI displays `checkout-error`, **never** opens WhatsApp, **never** clears the cart, and shows **no** fake confirmation.

### Exact WhatsApp message (`src/lib/whatsapp/message.ts`)
Sent to **`https://wa.me/923196526413?text=<encodeURIComponent(message)`** (destination read from `restaurant_settings.whatsapp_number`, seeded `923196526413`):

```text
AL AZIZ RESTAURANT SAHIWAL

New Customer Order

Order Reference: AZ-123456

Customer Name: <name>
Customer Phone: <03XXXXXXXXX>

Order Type: Delivery        (or Takeaway / Dine In)

Delivery Address: <address>   (delivery only — plus Area / Locality and Delivery Notes when provided)

ORDER DETAILS:

1. <Dish Name EN>
Portion: Half|Full|Single
Quantity: <N>
Price: Rs. <unit price incl. options, comma-formatted>
Instructions: <instructions or None>
Options: <option names>       (line included ONLY when options were chosen)

Subtotal: Rs. <subtotal>
Delivery Charges: To be confirmed on WhatsApp   (or Rs. 0 on non-delivery, or Rs. <fee> if admin set a fee)
Total Amount: Rs. <total> (delivery charges to be confirmed on WhatsApp)  [suffix shown only when fee is null on delivery]

Additional Instructions: <notes or None>

Please confirm this order.
```
When admin sets a numeric `delivery_fee_pkr`, `Delivery Charges:` shows that exact `Rs. X` amount and `Total Amount` has no suffix. The WhatsApp link is **never auto-opened or auto-redirected** — the customer clicks `Send Order on WhatsApp` themselves.

---

## 10. Optional `notify-new-order` Edge Function (DON'T deploy on shared POS project)

Source: `supabase/functions/notify-new-order/index.ts`.

The website already works completely **without** an Edge Function (customer sends their saved order to `923196526413` via `wa.me`). This function is **optional** for restaurants that want an **automatic counter push alert** via Meta's WhatsApp Cloud API when a new order row is inserted in Postgres.

What it does:
- Accepts `POST` only. Checks header `x-webhook-secret` against `ORDER_WEBHOOK_SECRET` secret (returns `401` otherwise).
- Reads `record` from the Database Webhook JSON payload; ignores non-`orders` tables; looks up the order by `id` in `RESTAURANT_DB_SCHEMA` (env secret; defaults to `public` — so on shared-schema installs **must be set to `al_aziz`** if you were to run it on a dedicated project mirroring that schema) using service-role key.
- If `WHATSAPP_CLOUD_TOKEN` or `WHATSAPP_CLOUD_PHONE_NUMBER_ID` is not set, returns `200` `{ notified: false, ... }` harmlessly.
- If configured, sends a short message via `https://graph.facebook.com/v21.0/<phone_number_id>/messages` to `NOTIFY_WHATSAPP_TO` or `restaurant_settings.whatsapp_number`.

Secrets / settings for a **dedicated** Supabase project only:
- `ORDER_WEBHOOK_SECRET` (set with `supabase secrets set ORDER_WEBHOOK_SECRET="<random-long-secret>"`).
- `RESTAURANT_DB_SCHEMA` (`supabase secrets set RESTAURANT_DB_SCHEMA="public"` for a `public` install — `notify-new-order` defaults to `public`).
- `WHATSAPP_CLOUD_TOKEN`, `WHATSAPP_CLOUD_PHONE_NUMBER_ID` (optional — from Meta Business / WhatsApp Cloud console; Meta requires an approved template or open customer-service window for business-initiated messages).
- `NOTIFY_WHATSAPP_TO` (optional override recipient in international digits).
- `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are **automatically injected** by Supabase Edge Functions — do not hardcode them in code.

Example deploy on a **dedicated** project (`--no-verify-jwt` so Database Webhooks aren't rejected by Supabase JWT gateway; our own `x-webhook-secret` guard inside the function still enforces `401` on missing/wrong secret):
```bash
supabase link --project-ref <DEDICATED_RESTAURANT_PROJECT_REF>
supabase secrets set ORDER_WEBHOOK_SECRET="<random-secret>" RESTAURANT_DB_SCHEMA="public"
supabase functions deploy notify-new-order --project-ref <DEDICATED_RESTAURANT_PROJECT_REF> --no-verify-jwt
```
Then in Supabase Dashboard on that dedicated project: **Database → Webhooks → Create a new webhook**:
- Table: `orders` (schema `public` on dedicated project), Event: `INSERT`
- Method: `POST`, URL: `https://<DEDICATED_PROJECT_REF>.functions.supabase.co/notify-new-order`
- HTTP Header: `x-webhook-secret: <your ORDER_WEBHOOK_SECRET>`

> **DO NOT deploy `notify-new-order` to the shared POS project (`svnbkrosubdjwamhvklp`), and do NOT create webhooks on that shared project from this setup.**  
> Supabase Edge Functions are **project-scoped**, not schema-scoped: deploying functions or changing webhook settings on `svnbkrosubdjwamhvklp` can collide with or affect the POS application sharing that project. This function has intentionally **not** been deployed there — live Al Aziz uses the primary customer-initiated WhatsApp flow, which needs no Edge Function.

---

## 11. Deploying to Vercel

For production, we recommend **Path A (a dedicated Supabase project on `public`)** so you never share infrastructure with another app. Deploying against an isolated `al_aziz` schema also works — just set `NEXT_PUBLIC_SUPABASE_DB_SCHEMA=al_aziz` and keep `SUPABASE_SERVICE_ROLE_KEY` secret.

1. **Push this repository to GitHub/GitLab/Bitbucket** (confirm `.env.local` is ignored — run `git status` and verify `.env.local` is not listed).
2. On [vercel.com/new](https://vercel.com/new), click **Import** next to your repository:
   - Framework Preset: **Next.js** (auto-detected)
   - Root Directory: `.` (or `al-aziz-restaurant` if monorepo subdirectory)
   - Build Command: `npm run build` (default — includes ESLint on `src`/`tests` via Next 15 unless disabled)
   - Output Directory / Install Command: leave Vercel defaults (`npm install`)
3. Under **Environment Variables**, add for **Production** (and **Preview** if desired):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only secret — never expose in client envs)
   - `NEXT_PUBLIC_SUPABASE_DB_SCHEMA` (`public` for a fresh dedicated project; `al_aziz` for the live shared schema)
   - `NEXT_PUBLIC_SITE_URL` (`https://<your-vercel-domain>.vercel.app` — update to your final custom domain too)
   - `NEXT_PUBLIC_WHATSAPP_NUMBER` = `923196526413` (optional fallback)
   - Note: `ADMIN_EMAIL`/`ADMIN_PASSWORD`/`STAFF_EMAIL`/`STAFF_PASSWORD` are only needed for running test suites — they are not required for the website runtime and can be omitted from Vercel.
4. In **Supabase Dashboard → Authentication → URL Configuration** on your restaurant's Supabase project:
   - Set **Site URL** to your production URL (`https://<your-domain>`).
   - Add Redirect URLs `https://<your-domain>/auth/callback`, `https://<your-domain>/login`, and `https://<your-domain>/admin` if using confirmation/callback links (email/password sign-in at `/login` works directly via `signInWithPassword`, and `/auth/callback` route is included for auth code exchanges).
5. Click **Deploy**. Once live:
   - Sign in at `https://<your-domain>/login` with your bootstrapped admin account (Section 7).
   - Verify `/admin/settings` WhatsApp number is `923196526413` and `delivery_fee_pkr` is `NULL` (confirmed on WhatsApp) or your confirmed real fee.

Admin-uploaded images (`image_path` like `menu/...`) resolve from the configured Supabase Storage public `menu-images` bucket; `next.config.ts` already allows remote images from `**.supabase.co` and the exact `NEXT_PUBLIC_SUPABASE_URL` hostname. Local images (`/images/...`, `/brand/...`) are served straight from `public/` (`.webp` format preference enabled in Next Image).

---

## 12. Testing & Quality Checks (24 Scenarios)

The repository ships **exactly 24 named test scenarios** across 3 layers (`S01`–`S24`) plus reusable unit tests for sub-cases inside those scenarios.

### Commands
Run sequentially (running ESLint concurrently with `next build` can exhaust sandbox CPU/memory):

```bash
# 1. Lint (src + tests) — passes clean
npm run lint

# 2. Strict TypeScript check (tsc --noEmit over src and tests) — passes clean
npm run typecheck

# 3. Unit (4) + live Supabase integration (4) = 8 scenarios
#    Unit suite needs no network/Supabase. Integration suite needs NEXT_PUBLIC_SUPABASE_*,
#    SUPABASE_SERVICE_ROLE_KEY, and NEXT_PUBLIC_SUPABASE_DB_SCHEMA in .env.local.
npm run test

# 4. Production build (must run before Playwright's built-in webServer on port 3100)
npm run build

# 5. Playwright E2E (16 browser scenarios) — auto-starts production server on 127.0.0.1:3100
npm run test:e2e

# To run E2E against an already-running server (e.g. port 3000) instead of port 3100:
# PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npm run test:e2e
```

Test-specific environment prerequisites:
- `npm run test` (`test:unit` + `test:integration`):
  - Unit tests (`vitest.config.ts`, jsdom env URL `http://127.0.0.1/`, `tests/unit/setup.ts` extending `@testing-library/jest-dom/matchers`) run in isolation, no DB needed.
  - Integration tests (`vitest.integration.config.ts`, loads `.env.local` + `.env.test`, Node env) run live against the schema in `NEXT_PUBLIC_SUPABASE_DB_SCHEMA` (`al_aziz` on live project, or `public` on your test project). **They use service-role privileges to test admin settings & cleanup**, so point them at your Al Aziz schema — never at POS `public` on a shared project.
- `npm run test:e2e` (`playwright.config.ts`, 1 worker, `fullyParallel: false`, loads `.env.local`):
  - Requires `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `STAFF_EMAIL`, `STAFF_PASSWORD` of real restaurant staff accounts in `<schema>.profiles`.
  - Never contacts real WhatsApp: browser contexts route `https://wa.me/**` and fulfill locally to assert navigation only on user click.
  - Cleans up its created orders (`order_items`, `orders`, audit logs for them, `phone:...` rate-limit keys), temp categories/dishes/options, uploaded Storage objects, and temp staff Auth/profile accounts inside `try/finally` blocks. Seed reference data (`9/68/101`) is restored/preserved (`S08` and `S22` use `try/finally` and delete their temp items).

### All 24 Scenarios Matrix

**Unit (`tests/unit/scenarios.test.ts` — `npm run test:unit`)**
| ID | Scenario | What it verifies |
| --- | --- | --- |
| **S01** | WhatsApp message format & URL builder | Exact header/ref/customer/portion/quantity/unit price/instructions/subtotal/`Delivery Charges: To be confirmed on WhatsApp`/`Total Amount`/`Additional Instructions`/`Please confirm this order.`; delivery-only address block; fixed delivery fee vs `null`; URL encoding to `923196526413` |
| **S02** | Pricing & portion honesty | `Half`/`Full` only on 33 reference Half/Full items; `Single` on 35 Single-only items (never invented); `getAvailablePrices`, `getStartingPrice`, `isValidPortionForItem`, `portionLabel`, `computeUnitPrice` with option deltas, integer PKR totals, qty `1..50` bounds |
| **S03** | Checkout Zod validation & phone normalization | Delivery requires `deliveryAddress` ≥ 8 chars; Takeaway/Dine In don't; `03XXXXXXXXX` (11 digits) and `+92`/`0092` normalization; invalid formats rejected; delivery-disabled schema rules |
| **S04** | Image upload byte-level validation | Real PNG/JPEG/WebP magic bytes accepted; spoofed `.png` text/GIF/polyglot bytes rejected; exact 5 MiB boundary accepted and `5 MiB + 1 byte` rejected |

**Live Supabase Integration (`tests/integration/scenarios.test.ts` — `npm run test:integration`)**
| ID | Scenario | What it verifies |
| --- | --- | --- |
| **S05** | Live menu & atomic `create_order` | Live schema returns 9 categories and 68 items with reference prices; `create_order` RPC persists order + snapshot lines and ignores spoofed client prices; invalid address/phone/portion/minimum failures produce zero partial DB rows |
| **S06** | Anon RLS isolation | Anon key can read public menu/available prices/settings; cannot read `orders`, `order_items`, `profiles`, `admin_audit_logs`; cannot mutate menu/prices/settings; cannot call `create_order` RPC directly |
| **S07** | Staff RLS & triggers | Staff user can update allowed status (`confirmed`) and cannot set `cancelled` or edit `total_pkr`/`customer_phone` (`guard_order_staff_update`), cannot modify menu items/prices (`RLS`), cannot escalate own `profiles.role` to `admin` |
| **S08** | Admin settings & price config + audit | Admin updates settings (`delivery_fee_pkr`, `minimum_order_pkr`, delivery toggle) affecting server order totals; toggles Half price `is_available` (hiding from anon while Full stays available); audit log recorded — all restored in `finally` |

**Playwright Browser E2E (`tests/e2e/platform.spec.ts` — `npm run test:e2e`)**
| ID | Exact scenario title | What it verifies |
| --- | --- | --- |
| **S09** | Homepage & hero — auto hero, 3D touch, curated compact home, auto Testimonial carousel (0 buttons), Menu full 68 dishes, About/Visit & clean JSON-LD | `hero-section` CTAs + 3D raised button boxShadow; cardless hero auto-advances + manual dot/arrows work, `hero-add-dish` absent, textless dots; curated compact home (`#menu-categories`, 6 `#signature-dishes` cards, `#order-online` steps, compact `#pictorial-gallery` auto-sliding 3D carousel with 12 loaded `pictorial-photo` images from `/images/pictorial/` (people, restaurant ambience & kitchen scenes — no `/images/dishes/` menu images, 0 buttons/links) (`src/components/home/pictorial-section.tsx`), zero `#complete-menu`/`menu-explorer`/`menu-search-input`/`#our-story`/`#gallery` on `/`); `#location` then `#testimonials` in that exact DOM order on `/`, testimonial section has **0 `button` and 0 `a[href]`** with 6 cards auto-sliding (`track` `x` position changes on its own); `home-category-bbq` → `/menu?category=bbq` (10 BBQ dishes); `Menu` nav → `/menu` all 68 dishes; `About` nav → `#our-story`, `#why-us`, 8 `#gallery figure` on `/about`; `Visit Us` nav → `#location` and working WhatsApp review composer (`reviews-section`) on `/visit`; JSON-LD clean (`Restaurant`, `priceRange: "Rs 70 – Rs 4300"`, no `aggregateRating`/`review`/`reviews`) |
| **S10** | Mobile navigation — hamburger, 4 page links, touch targets and keyboard Escape | At 375px, `mobile-menu-toggle` ≥ 44×44px with `aria-expanded` toggling, `mobile-nav-panel` has exactly 4 page links (Home, Menu, About, Visit Us) + phone `tel:` link, Escape closes panel, clicking `Menu` navigates to `/menu` and closes drawer |
| **S11** | Menu loads from Supabase — 9 categories and 68 real dishes | `/api/menu` returns 9 categories, 68 items and `settings.deliveryFeePkr: null`; `/menu` renders `"Showing 68 of 68 dishes"`, 68 `[data-dish-name]` cards and 10 filter-group buttons (All + 9 categories) |
| **S12** | Category filter — filters dishes accurately and resets to All | Filters `bbq` (10), `tandoor` (4) and `drinks` (8) to their exact `/api/menu` category counts with `aria-pressed="true"` on active chip, and `category-filter-all` resets to 68 cards |
| **S13** | Search — English and Urdu keyword matching and clear/reset | `menu-search-input` matches English keywords and Urdu keywords (e.g. `چکن`), clear/reset restores 68 |
| **S14** | Half/Full — only real Half and Full options on karahi and real PKR prices | `Al Aziz Special Desi Murgh Karahi` dialog shows `portion-half` and `portion-full` and zero `portion-single`; Half price (`Rs 1,900` ref) then Full price (`Rs 3,700` ref — compared against live `/api/menu` numbers) with `aria-checked` states and exact `dish-live-price` |
| **S15** | Single price — single-priced items expose ONLY Single, never invented Half/Full | `/api/menu` has exactly 35 Single-only items; sampled `Chicken Biryani` and `Special Kheer` show only `portion-single` (selected `aria-checked`), zero Half/Full buttons, exact reference price and Escape closes dialog (`dish-dialog` count 0) |
| **S16** | Quantity & instructions — modal stepper, live price and instructions saved on cart item | Dish modal quantity stepper updates `dish-quantity` and live line total; `dish-instructions` text saved on the cart item |
| **S17** | Cart add/remove/add-more, subtotal, localStorage persistence and clear cart | Cart drawer (`cart-drawer`) quantity controls (`cart-qty-*`, `cart-portion-*`, `cart-line-total-*`), subtotal, edit instructions, remove item, close/add-more, `localStorage` (`al-aziz-cart-v1`) persistence across reload, clear cart (`cart-clear-button`) |
| **S18** | Checkout & delivery validation — name, 03 phone, delivery-only address and order type switching | Empty submit flags `error-customerName`, `error-customerPhone`, `error-deliveryAddress` without `order-confirmation`; invalid `12345` phone rejected; switching order type via label (Takeaway / Dine In / Home Delivery) hides/restores `delivery-fields`, `checkout-address`, `checkout-area`, `checkout-delivery-instructions`; `wa.me` never called |
| **S19** | Supabase order save — order is persisted atomically in Supabase before confirmation | Chicken Biryani ×2 (`Rs 1,600` subtotal) delivery checkout with address/area/instructions saves to Supabase before showing `order-confirmation` (`AZ-XXXXXX`), `cart-badge` becomes `0`, DB row + item snapshots (`item_name_en_snapshot`, `portion`, `unit_price_pkr`, `line_total_pkr`, `special_instructions`) match — cleaned up |
| **S20** | WhatsApp format — exact message link and wa.me opened ONLY after successful DB save & user action | Special Kheer Single takeaway with notes (`Special Kheer` Rs 200) saves to DB, confirmation says restaurant confirms on WhatsApp, `send-whatsapp-button` href has exact header/ref/type/portions/prices/subtotal/total/additional-instructions format (no `Delivery Address:` on takeaway); `waCalls` is 0 before click and ≥ 1 only after clicking link — order cleaned up |
| **S21** | Admin auth guard — /admin protected, staff restricted to orders and cannot cancel or edit prices in UI | Anon `/admin` → `/login`; staff login → `/admin/orders` (no `Dashboard Overview`); sidebar has zero links to `/admin/menu`, `/admin/categories`, `/admin/settings`, `/admin/staff`, `/admin/audit-logs`; direct navigation to all of those redirects staff back to `/admin/orders`; staff order modal has zero `cancelled` option and no `input[type="number"]` price/total inputs — temp order cleaned up |
| **S22** | Admin menu CRUD, price management & validated image upload (real server endpoints) | `/api/upload` real HTTP checks: unauth `403`, fake PNG bytes `400`, >5 MiB file `400`, valid 48×48 PNG `201` (`imagePath`/`path` + `publicUrl` returns `200`); category create (`Category added`)/delete via UI; dish create Half `1100`/Full `2200` visible publicly; edit Half `1450` and disable Full (`price-full-enabled`) so public shows Half `Rs. 1,450` only and no Full; options CRUD (add/edit/delete via UI, required group blocks Add-to-cart until chosen, Half `1450` + option `180` = `Rs. 1,630` live price), `/api/orders` server RPC computes `1630` subtotal/total ignoring spoofed client prices and WhatsApp text includes `Options:`; delete dish & category; `/admin/staff` lists exactly `profiles` count, creates temp staff account, role changes `staff ↔ admin` reflected in DB, Remove Access deletes profile row only while pre-existing admins remain — full `try/finally` cleanup restores DB, storage and removes test Auth user |
| **S23** | Admin order status management — all seven statuses manageable by admin and audit logged | Admin moves orders through `confirmed`, `preparing`, `ready`, `out_for_delivery` (`Out for Delivery`), `completed` and cancels a second order; row labels and DB statuses verified; `admin_audit_logs` has `order_status_changed` trigger events and `/admin/audit-logs` UI renders them; orders & logs cleaned up |
| **S24** | Responsive widths — zero horizontal overflow from 320px to desktop and mobile cart bar never covers footer | `320, 375, 390, 430, 768, 1024, 1440` px with `reducedMotion: "reduce"`, `scrollWidth <= innerWidth` across pages/routes, mobile cart bar never overlaps/covers footer |

---

## 13. Repository Structure & Image Credits

```
├── public/
│   ├── brand/al-aziz-urdu-logo.webp   # Original byte-identical Urdu-only logo (ONLY lockup logo)
│   ├── fonts/                        # Self-hosted Manrope, Fraunces, Noto Nastaliq Urdu .woff2
│   └── images/
│       ├── CREDITS.md                # Exact provenance & per-dish usage for all 52 image files
│       ├── hero/                     # 5 reference cutout WebPs (karahi, seekh, bbq, biryani, naan)
│       ├── dishes/                   # 38 used dish WebPs + reference cutouts
│       └── restaurant/               # Real Multan Road building photo & family spread photo
├── scripts/
│   ├── bootstrap-admin.mjs           # Safe Auth Admin API + schema profiles bootstrap helper
│   ├── reference-menu-source.json    # Original reference menu structure source
│   └── render-shared-sql.mjs         # Whitelist renderer for shared schema `al_aziz` (POS-safe)
├── src/
│   ├── app/
│   │   ├── (site)/                   # /, /menu, /about, /visit, /checkout (public shell + JSON-LD)
│   │   ├── admin/                    # /admin (+ orders, menu, categories, staff, settings, audit-logs)
│   │   ├── login/                    # /login (outside /admin and (site) layouts)
│   │   ├── api/{menu,orders,upload}/ # Server API routes (orders RPC, validated admin uploads)
│   │   └── sitemap.ts, robots.ts ...
│   ├── components/                   # hero, home, menu, cart, checkout, ui, admin managers
│   ├── data/                         # seed-menu.json (9/68/101/6), hero-slides.json, reference URLs
│   ├── features/
│   │   ├── admin/actions.ts          # Admin-only & role-guarded server actions
│   │   ├── cart/store.ts             # Zustand persisted cart `al-aziz-cart-v1`
│   │   ├── menu/data.ts              # getPublicMenu() (Supabase fetch, seed fallback on error only)
│   │   └── orders/order-service.ts   # Status helpers & labels
│   ├── lib/
│   │   ├── constants/brand.ts        # Verified brand facts, colors, labels (7 statuses)
│   │   ├── pricing/pricing.ts        # Integer PKR portion & option pricing utilities
│   │   ├── supabase/                 # client, server, admin, auth, middleware helpers (db: schema)
│   │   ├── validations/              # Zod schemas (checkout, order API, menu, category, settings, staff, options) & upload magic-byte checks
│   │   └── whatsapp/message.ts       # Exact WhatsApp message format and wa.me URL builder
│   ├── middleware.ts                 # Session refresh & /admin* auth protection
│   └── types/                        # Public menu, cart, order and DB row TypeScript types
├── supabase/
│   ├── migrations/0001..0004         # Schema, RLS/triggers/RPC, storage buckets/policies, seed menu
│   ├── functions/notify-new-order/   # Optional Edge Function (do NOT deploy on shared POS project)
│   ├── seed.sql                      # Reference menu seed (for local Supabase CLI seed)
│   └── config.toml                   # Local Supabase CLI config (public schema)
├── tests/
│   ├── unit/scenarios.test.ts        # S01–S04
│   ├── integration/scenarios.test.ts # S05–S08 (live Supabase schema)
│   └── e2e/platform.spec.ts          # S09–S24 (Playwright)
└── .env.example                      # Safe public env template (git-tracked; `.env*` ignored otherwise)
```

All image attributions, exact menu item-to-image mapping, AI-generated studio photo list, reference-supplied photos/cutouts and honest provenance notes are documented in **[`public/images/CREDITS.md`](public/images/CREDITS.md)**.


### Scroll animations

Scroll-triggered entrance animations use a shared `Reveal` primitive (`src/components/ui/scroll-reveal.tsx`, built on `framer-motion` with `useReducedMotion`): section headings (`SectionHeading`, opt-out via `animate={false}`), Home category tiles and signature dish cards, online-ordering steps, Story collage & copy, Why-Us perks, About gallery photos, Location & review blocks, CTA blocks, and `/menu` dish cards (`menu-explorer.tsx`, outside the sticky filter bar). All use smooth ease-out `[0.22, 1, 0.36, 1]`, staggered `delay` per row/item, `viewport={{ once: true }}` so they play once and settle without transform, vertical-only motion so there is zero horizontal overflow, and instant static rendering when `prefers-reduced-motion` is enabled.
