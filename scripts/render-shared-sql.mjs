#!/usr/bin/env node
/**
 * Renders canonical public-schema migration SQL into an isolated PostgreSQL schema
 * (e.g. `al_aziz`) so Al Aziz can run inside a Supabase project that already uses
 * `public` for another application — without touching a single `public.*` object.
 *
 * Usage:
 *   node scripts/render-shared-sql.mjs <input.sql> <output.sql> [schemaName]
 *
 * Safety guarantees:
 * - Refuses schema name `public`.
 * - Rewrites ONLY explicit whitelisted identifiers (our 10 tables + 7 functions).
 * - Never rewrites `auth.users` or `storage.*`.
 * - Fails if ANY `public.<identifier>` reference remains afterwards.
 */
import fs from "node:fs";

const [input, output, schema = "al_aziz"] = process.argv.slice(2);
if (!input || !output) {
  console.error("Usage: node scripts/render-shared-sql.mjs <input.sql> <output.sql> [schemaName]");
  process.exit(1);
}
if (!/^[a-z][a-z0-9_]*$/.test(schema) || schema === "public") {
  throw new Error(`Refusing to render into schema "${schema}". Use a dedicated schema such as "al_aziz".`);
}

const identifiers = [
  "menu_item_prices",
  "menu_item_options",
  "restaurant_settings",
  "admin_audit_logs",
  "menu_categories",
  "menu_items",
  "order_items",
  "order_rate_limits",
  "profiles",
  "orders",
  "guard_profile_admin_count",
  "guard_order_staff_update",
  "is_staff_or_admin",
  "set_updated_at",
  "write_audit_log",
  "is_admin",
  "create_order"
].sort((a, b) => b.length - a.length);

const pattern = new RegExp(`\\bpublic\\.(${identifiers.join("|")})\\b`, "g");

let sql = fs.readFileSync(input, "utf8");
sql = sql.replace(
  /set search_path = public, pg_temp/g,
  `set search_path = ${schema}, pg_temp`
);
sql = sql.replace(pattern, `${schema}.$1`);

const remaining = sql.match(/\bpublic\.[a-zA-Z_][a-zA-Z0-9_]*/gi);
if (remaining) {
  throw new Error(`Unsafe leftover public references: ${Array.from(new Set(remaining)).join(", ")}`);
}
if (/evidence\b/.test(sql)) {
  throw new Error("Refusing SQL referencing an unrelated storage bucket.");
}

const header = `-- Rendered for isolated PostgreSQL schema "${schema}" (do not edit by hand).\n` +
  `create schema if not exists ${schema};\n` +
  `grant usage on schema ${schema} to anon, authenticated, service_role;\n\n`;

fs.writeFileSync(output, header + sql, "utf8");
console.log(`Rendered ${input} -> ${output} (schema: ${schema}, ${sql.length} chars)`);
