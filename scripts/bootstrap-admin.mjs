#!/usr/bin/env node
/**
 * Bootstrap a brand-new restaurant admin or staff login in Supabase Auth AND insert
 * their row in the selected restaurant schema's `profiles` table.
 *
 * IMPORTANT SAFETY DESIGN:
 * - There is deliberately NO `on auth.users` trigger. On a shared Supabase project,
 *   POS users sign up into `auth.users` too — an auth trigger would wrongly grant them
 *   rows in the restaurant `profiles` table.
 * - This script ONLY creates a BRAND-NEW Auth user via `auth.admin.createUser`.
 *   If the email already exists in Auth, it STOPS without modifying that existing user
 *   (so POS Auth users can never be edited by mistake). If that email already belongs
 *   to an Auth user, sign in with it manually or insert a row into `<schema>.profiles`
 *   yourself only if you are certain it belongs to this restaurant.
 * - Writes `profiles` ONLY inside `NEXT_PUBLIC_SUPABASE_DB_SCHEMA` (default `public`).
 * - Uses the Supabase Auth Admin API (`auth.admin.createUser`), NOT signup SQL.
 *
 * Usage (from project root, with .env.local present):
 *   node scripts/bootstrap-admin.mjs --email owner@example.com --password 'StrongPass123!' --name "Al Aziz Owner" --role admin
 *   node scripts/bootstrap-admin.mjs --email cashier@example.com --password 'StrongPass456!' --name "Counter Staff" --role staff
 */
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local", override: false });
dotenv.config({ path: ".env", override: false });

function arg(flag) {
  const idx = process.argv.indexOf(flag);
  return idx >= 0 ? process.argv[idx + 1] : undefined;
}

if (process.argv.includes("--help") || process.argv.includes("-h")) {
  console.log("Usage: node scripts/bootstrap-admin.mjs --email <email> --password <password> [--name \"Full Name\"] [--role admin|staff]");
  process.exit(0);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const schema = process.env.NEXT_PUBLIC_SUPABASE_DB_SCHEMA || "public";

if (!url || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment / .env.local.");
  process.exit(1);
}

const email = String(arg("--email") || process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const password = String(arg("--password") || process.env.ADMIN_PASSWORD || "");
const fullName = String(arg("--name") || arg("--full-name") || "Al Aziz Team Member").trim();
const role = String(arg("--role") || "admin").trim();

if (!email || password.length < 8 || !["admin", "staff"].includes(role)) {
  console.error("Provide a valid --email, a --password of at least 8 characters, and --role admin or staff.");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  db: { schema },
  auth: { persistSession: false, autoRefreshToken: false }
});

const { data: created, error: authErr } = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { full_name: fullName, app_only: schema === "public" ? "al_aziz" : schema }
});

if (authErr || !created?.user) {
  console.error(`Refused / failed to create a NEW Auth user: ${authErr?.message || "Unknown error"}`);
  console.error("Safety rule: this script never modifies an existing Auth user (protects shared POS users).");
  process.exit(1);
}

const { error: profErr } = await supabase
  .from("profiles")
  .insert({ id: created.user.id, full_name: fullName, role });

if (profErr) {
  await supabase.auth.admin.deleteUser(created.user.id).catch(() => null);
  console.error(`Failed to insert ${schema}.profiles row (rolled back newly created Auth user): ${profErr.message}`);
  process.exit(1);
}

console.log(`Created ${role} account in ${schema}.profiles`);
console.log(`  Email: ${email}`);
console.log(`  User ID: ${created.user.id}`);
console.log(`  Database schema: ${schema}`);
