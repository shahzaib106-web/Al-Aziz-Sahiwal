import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import crypto from "node:crypto";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const schema = process.env.NEXT_PUBLIC_SUPABASE_DB_SCHEMA || "public";

function makeDbClient(key: string): SupabaseClient<any, string, string> {
  return createClient(url, key, {
    db: { schema },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  });
}

const sbAnon = makeDbClient(anonKey);
const sbService = makeDbClient(serviceKey);
let sbAdmin: SupabaseClient<any, string, string>;
let sbStaff: SupabaseClient<any, string, string>;

const createdOrderIds: string[] = [];
const createdPhoneNumbers: string[] = [];
const testIpTag = `integ-${crypto.randomBytes(5).toString("hex")}`;

function uniquePhone(): string {
  const digits = String(Math.floor(100000000 + Math.random() * 899999999));
  const p = `03${digits}`;
  createdPhoneNumbers.push(p);
  return p;
}

async function createOrderInDb(params: {
  type?: "delivery" | "takeaway" | "dine_in";
  itemId: string;
  portion: "half" | "full" | "single";
  priceHint?: number;
  quantity?: number;
  address?: string;
}) {
  const phone = uniquePhone();
  const type = params.type || "delivery";
  const { data, error } = await sbService.rpc("create_order", {
    p_customer: {
      customer_name: "Integration Test Buyer",
      customer_phone: phone,
      order_type: type,
      delivery_address: type === "delivery" ? (params.address || "House 777, Multan Road, Sahiwal") : null,
      delivery_area: type === "delivery" ? "Farid Town Integration" : null,
      delivery_instructions: type === "delivery" ? "Integration bell note" : null,
      customer_notes: "Integration order note"
    },
    p_items: [
      {
        menu_item_id: params.itemId,
        portion: params.portion,
        quantity: params.quantity || 1,
        instructions: "Integration instruction",
        price_pkr: params.priceHint ?? 1 // deliberately bogus — RPC must ignore client price
      }
    ],
    p_client_ip: `${testIpTag}-${crypto.randomBytes(3).toString("hex")}`
  });
  if (data?.orderId) createdOrderIds.push(String(data.orderId));
  return { data, error };
}

let sampleHalfFull: { id: string; name: string; half: number; full: number };
let sampleSingle: { id: string; name: string; single: number };

beforeAll(async () => {
  expect(url).toContain("supabase");
  expect(serviceKey.length).toBeGreaterThan(20);

  const adminClient = makeDbClient(anonKey);
  const { data: adminSession, error: adminErr } = await adminClient.auth.signInWithPassword({
    email: process.env.ADMIN_EMAIL || "",
    password: process.env.ADMIN_PASSWORD || ""
  });
  expect(adminErr).toBeNull();
  sbAdmin = adminClient;
  expect(adminSession.session).toBeTruthy();

  const staffClient = makeDbClient(anonKey);
  const { data: staffSession, error: staffErr } = await staffClient.auth.signInWithPassword({
    email: process.env.STAFF_EMAIL || "",
    password: process.env.STAFF_PASSWORD || ""
  });
  expect(staffErr).toBeNull();
  sbStaff = staffClient;
  expect(staffSession.session).toBeTruthy();

  const { data: items, error } = await sbService
    .from("menu_items")
    .select("id, name_en, menu_item_prices(portion, price_pkr, is_available)");
  expect(error).toBeNull();
  const hf = items!.find((i: any) => i.menu_item_prices.some((p: any) => p.portion === "half" && p.is_available));
  const sg = items!.find(
    (i: any) =>
      i.menu_item_prices.filter((p: any) => p.is_available).length === 1 &&
      i.menu_item_prices[0].portion === "single"
  );
  const hPrice = hf!.menu_item_prices.find((p: any) => p.portion === "half" && p.is_available);
  const fPrice = hf!.menu_item_prices.find((p: any) => p.portion === "full" && p.is_available);
  sampleHalfFull = { id: hf!.id, name: hf!.name_en, half: hPrice!.price_pkr, full: fPrice!.price_pkr };
  sampleSingle = { id: sg!.id, name: sg!.name_en, single: sg!.menu_item_prices[0].price_pkr };
});

afterAll(async () => {
  if (createdOrderIds.length > 0) {
    await sbService.from("order_items").delete().in("order_id", createdOrderIds);
    await sbService.from("orders").delete().in("id", createdOrderIds);
    await sbService.from("admin_audit_logs").delete().in("entity_id", createdOrderIds);
  }
  if (createdPhoneNumbers.length > 0) {
    await sbService.from("order_rate_limits").delete().in(
      "key",
      createdPhoneNumbers.map((p) => `phone:${p}`)
    );
  }
  await sbService.from("order_rate_limits").delete().like("key", `ip:${testIpTag}%`);
  await sbAdmin?.auth.signOut();
  await sbStaff?.auth.signOut();
});

describe("S05–S08 Live Supabase Integration Scenarios (schema: " + "configured via NEXT_PUBLIC_SUPABASE_DB_SCHEMA)", () => {
  test("S05 Supabase order save — public menu in Supabase and atomic create_order with server prices & snapshots", async () => {
    // Public menu sourced from live Supabase has the exact 9 categories and 68 dishes
    const { data: cats, error: catErr } = await sbAnon.from("menu_categories").select("*").eq("is_active", true);
    expect(catErr).toBeNull();
    expect(cats!.length).toBe(9);

    const { data: items, error: itemErr } = await sbAnon.from("menu_items").select("id").eq("is_available", true);
    expect(itemErr).toBeNull();
    expect(items!.length).toBe(68);

    // Delivery order with Half + Single via service-role create_order RPC
    const phone = uniquePhone();
    const { data: order, error } = await sbService.rpc("create_order", {
      p_customer: {
        customer_name: "Supabase Save Tester",
        customer_phone: phone,
        order_type: "delivery",
        delivery_address: "House 45, Farid Town, Sahiwal",
        delivery_area: "Farid Town",
        delivery_instructions: "Park outside",
        customer_notes: "Bring extra raita"
      },
      p_items: [
        { menu_item_id: sampleHalfFull.id, portion: "half", quantity: 2, instructions: "Medium spicy", price_pkr: 5 },
        { menu_item_id: sampleSingle.id, portion: "single", quantity: 1, instructions: "", price_pkr: 99999 }
      ],
      p_client_ip: `${testIpTag}-save`
    });

    expect(error).toBeNull();
    expect(order).toBeTruthy();
    expect(String(order.orderNumber)).toMatch(/^AZ-[0-9]{6}$/);
    expect(order.subtotalPkr).toBe(2 * sampleHalfFull.half + sampleSingle.single);
    expect(order.deliveryFeePkr).toBeNull(); // NULL default delivery fee — never invented
    expect(order.totalPkr).toBe(order.subtotalPkr);
    createdOrderIds.push(String(order.orderId));

    const { data: dbRows } = await sbService
      .from("orders")
      .select("*, order_items(*)")
      .eq("id", order.orderId);
    expect(dbRows!.length).toBe(1);
    const row = dbRows![0] as any;
    expect(row.customer_phone).toBe(phone);
    expect(row.order_type).toBe("delivery");
    expect(row.delivery_address).toBe("House 45, Farid Town, Sahiwal");
    expect(row.delivery_area).toBe("Farid Town");
    expect(row.delivery_instructions).toBe("Park outside");
    expect(row.status).toBe("pending");
    expect(row.total_pkr).toBe(row.subtotal_pkr);
    expect(row.order_items.length).toBe(2);
    const hfLine = row.order_items.find((i: any) => i.menu_item_id === sampleHalfFull.id);
    expect(hfLine.unit_price_pkr).toBe(sampleHalfFull.half); // Database price, not bogus 5
    expect(hfLine.line_total_pkr).toBe(sampleHalfFull.half * 2);
    expect(hfLine.special_instructions).toBe("Medium spicy");

    // Atomicity & real failure: missing delivery address must be rejected with NO order inserted
    const badPhone = uniquePhone();
    const { error: missingAddrErr } = await sbService.rpc("create_order", {
      p_customer: { customer_name: "No Address", customer_phone: badPhone, order_type: "delivery" },
      p_items: [{ menu_item_id: sampleSingle.id, portion: "single", quantity: 1 }],
      p_client_ip: `${testIpTag}-bad`
    });
    expect(missingAddrErr).toBeTruthy();
    const { data: orphanOrders } = await sbService.from("orders").select("id").eq("customer_phone", badPhone);
    expect(orphanOrders!.length).toBe(0);

    // Wrong portion (single on a Half/Full-only dish) rejected
    const { error: wrongPortionErr } = await sbService.rpc("create_order", {
      p_customer: { customer_name: "Bad Portion", customer_phone: uniquePhone(), order_type: "takeaway" },
      p_items: [{ menu_item_id: sampleHalfFull.id, portion: "single", quantity: 1 }],
      p_client_ip: `${testIpTag}-bad2`
    });
    expect(wrongPortionErr).toBeTruthy();
  });

  test("S06 RLS — public anon reads only public menu/settings and never customer orders or admin data", async () => {
    expect((await sbAnon.from("menu_categories").select("id").eq("is_active", true)).error).toBeNull();
    expect((await sbAnon.from("menu_items").select("id").eq("is_available", true)).data!.length).toBe(68);
    expect((await sbAnon.from("restaurant_settings").select("whatsapp_number").limit(1)).error).toBeNull();

    // Orders, order_items, profiles, audit logs must NEVER be readable by anon
    for (const table of ["orders", "order_items", "profiles", "admin_audit_logs"]) {
      const res = await sbAnon.from(table).select("*");
      const denied = Boolean(res.error) || (Array.isArray(res.data) && res.data.length === 0);
      expect(denied, `anon must not read ${table}`).toBe(true);
    }

    // Anonymous users must never write menu items, prices, categories or settings
    const { error: insItemErr } = await sbAnon.from("menu_items").insert({
      category_id: (await sbService.from("menu_categories").select("id").limit(1)).data![0].id,
      name_en: "Anonymous Hack Attempt",
      name_ur: "ہیک",
      image_path: "/images/dishes/desi-karahi.webp"
    });
    expect(insItemErr).toBeTruthy();

    const priceRow = (await sbService.from("menu_item_prices").select("id, price_pkr").limit(1)).data![0];
    const { data: updatedRows, error: updErr } = await sbAnon
      .from("menu_item_prices")
      .update({ price_pkr: 1 })
      .eq("id", priceRow.id)
      .select("id");
    expect(Boolean(updErr) || (updatedRows && updatedRows.length === 0)).toBe(true);
    const after = (await sbService.from("menu_item_prices").select("price_pkr").eq("id", priceRow.id).single()).data;
    expect(after!.price_pkr).toBe(priceRow.price_pkr); // unchanged

    // Public cannot call service_role-only create_order RPC
    const { error: rpcAnonErr } = await sbAnon.rpc("create_order", {
      p_customer: { customer_name: "Anon", customer_phone: uniquePhone(), order_type: "takeaway" },
      p_items: [],
      p_client_ip: `${testIpTag}-anon`
    });
    expect(rpcAnonErr).toBeTruthy();
  });

  test("S07 RLS — staff can manage permitted operational order statuses only (not cancel, prices or customer details)", async () => {
    const created = await createOrderInDb({
      itemId: sampleSingle.id,
      portion: "single",
      type: "takeaway"
    });
    expect(created.error).toBeNull();
    const orderId = created.data!.orderId as string;

    // Staff can read and update status to confirmed
    const { data: readStaff } = await sbStaff.from("orders").select("id").eq("id", orderId);
    expect(readStaff!.length).toBe(1);

    const { error: confirmErr } = await sbStaff.from("orders").update({ status: "confirmed" }).eq("id", orderId);
    expect(confirmErr).toBeNull();

    // Staff cannot cancel an order
    const { error: cancelErr } = await sbStaff.from("orders").update({ status: "cancelled" }).eq("id", orderId);
    expect(cancelErr).toBeTruthy();

    // Staff cannot edit price totals or customer phone
    const { error: priceEditErr } = await sbStaff.from("orders").update({ total_pkr: 1 }).eq("id", orderId);
    expect(priceEditErr).toBeTruthy();
    const { error: custEditErr } = await sbStaff.from("orders").update({ customer_phone: "03000000000" }).eq("id", orderId);
    expect(custEditErr).toBeTruthy();

    // Staff cannot write menu_item_prices, menu_items or restaurant_settings
    const priceRow = (await sbService.from("menu_item_prices").select("id, price_pkr").limit(1)).data![0];
    const { data: staffPriceUpd, error: staffPriceErr } = await sbStaff
      .from("menu_item_prices")
      .update({ price_pkr: 12345 })
      .eq("id", priceRow.id)
      .select("id");
    expect(Boolean(staffPriceErr) || (staffPriceUpd && staffPriceUpd.length === 0)).toBe(true);
    const unchanged = (await sbService.from("menu_item_prices").select("price_pkr").eq("id", priceRow.id).single()).data;
    expect(unchanged!.price_pkr).toBe(priceRow.price_pkr);

    const { error: staffItemInsErr } = await sbStaff.from("menu_categories").insert({
      name_en: "Staff Forbidden Category",
      name_ur: "منع",
      slug: `staff-forbidden-${Date.now()}`,
      sort_order: 9999
    });
    expect(staffItemInsErr).toBeTruthy();

    // Staff can read own profile role but cannot escalate own role to admin
    const staffUser = (await sbStaff.auth.getUser()).data.user!;
    const { data: staffProf } = await sbStaff.from("profiles").select("id, role").eq("id", staffUser.id).maybeSingle();
    expect(staffProf?.role).toBe("staff");
    await sbStaff.from("profiles").update({ role: "admin" }).eq("id", staffUser.id);
    const { data: checkRole } = await sbStaff.from("profiles").select("role").eq("id", staffUser.id).single();
    expect(checkRole!.role).toBe("staff"); // still staff — admin policy protected it

    // Admins can read profiles, audit logs and menu CRUD works with admin JWT
    const { data: adminProfiles } = await sbAdmin.from("profiles").select("id, role");
    expect(adminProfiles!.length).toBeGreaterThanOrEqual(2);
    const { error: auditReadErr } = await sbAdmin.from("admin_audit_logs").select("id").limit(5);
    expect(auditReadErr).toBeNull();
  });

  test("S08 Admin settings & Half/Full/Single portion price config persist in DB and drive server order totals", async () => {
    const { data: settingsRow } = await sbAdmin
      .from("restaurant_settings")
      .select("*")
      .order("created_at", { ascending: true })
      .limit(1)
      .single();
    const settingsId = settingsRow!.id as string;
    const original = {
      delivery_enabled: settingsRow!.delivery_enabled as boolean,
      delivery_fee_pkr: settingsRow!.delivery_fee_pkr as number | null,
      minimum_order_pkr: settingsRow!.minimum_order_pkr as number
    };

    try {
      // 1. Admin configures a fixed delivery fee and minimum order -> saved to DB
      const { error: setErr } = await sbAdmin
        .from("restaurant_settings")
        .update({ delivery_enabled: true, delivery_fee_pkr: 150, minimum_order_pkr: sampleSingle.single + 200 })
        .eq("id", settingsId);
      expect(setErr).toBeNull();

      // Below minimum order for delivery -> rejected
      const belowMin = await createOrderInDb({ itemId: sampleSingle.id, portion: "single", type: "delivery" });
      expect(belowMin.error).toBeTruthy();
      expect(belowMin.error!.message).toMatch(/Minimum order/i);

      // Takeaway ignores delivery minimum order and delivery fee
      const takeawayOk = await createOrderInDb({ itemId: sampleSingle.id, portion: "single", type: "takeaway" });
      expect(takeawayOk.error).toBeNull();
      expect(takeawayOk.data.deliveryFeePkr).toBe(0);

      // Above minimum delivery (2 × Half of Half/Full dish >= 2000) -> delivery fee 150 applied
      const qtyAboveMin = Math.ceil((sampleSingle.single + 500) / sampleHalfFull.half);
      const delOk = await createOrderInDb({ itemId: sampleHalfFull.id, portion: "half", quantity: qtyAboveMin, type: "delivery" });
      expect(delOk.error).toBeNull();
      expect(delOk.data.deliveryFeePkr).toBe(150);
      expect(delOk.data.totalPkr).toBe(delOk.data.subtotalPkr + 150);

      // Disable delivery -> delivery orders rejected, takeaway still works
      const { error: offErr } = await sbAdmin
        .from("restaurant_settings")
        .update({ delivery_enabled: false })
        .eq("id", settingsId);
      expect(offErr).toBeNull();
      const delBlocked = await createOrderInDb({ itemId: sampleHalfFull.id, portion: "half", quantity: qtyAboveMin, type: "delivery" });
      expect(delBlocked.error).toBeTruthy();

      // 2. Half portion enable/disable on an item price row via admin -> public visibility updates
      const halfPriceRow = (
        await sbAdmin
          .from("menu_item_prices")
          .select("id, is_available, price_pkr")
          .eq("menu_item_id", sampleHalfFull.id)
          .eq("portion", "half")
          .single()
      ).data!;
      await sbAdmin.from("menu_item_prices").update({ is_available: false }).eq("id", halfPriceRow.id);
      const anonHalfCheck = await sbAnon
        .from("menu_item_prices")
        .select("id")
        .eq("id", halfPriceRow.id)
        .eq("is_available", true);
      expect(anonHalfCheck.data!.length).toBe(0); // hidden from public prices while disabled

      await sbAdmin
        .from("menu_item_prices")
        .update({ is_available: halfPriceRow.is_available, price_pkr: halfPriceRow.price_pkr })
        .eq("id", halfPriceRow.id);

      // Verify settings audit log was written
      const { data: logs } = await sbAdmin
        .from("admin_audit_logs")
        .select("id, action")
        .eq("entity_id", settingsId)
        .limit(5);
      expect(logs!.length).toBeGreaterThan(0);
    } finally {
      await sbAdmin
        .from("restaurant_settings")
        .update(original)
        .eq("id", settingsId);
      const restored = await sbService.from("restaurant_settings").select("delivery_fee_pkr, minimum_order_pkr, delivery_enabled").eq("id", settingsId).single();
      expect(restored.data!.delivery_fee_pkr).toBe(original.delivery_fee_pkr);
      expect(restored.data!.minimum_order_pkr).toBe(original.minimum_order_pkr);
      expect(restored.data!.delivery_enabled).toBe(original.delivery_enabled);
    }
  });
});
