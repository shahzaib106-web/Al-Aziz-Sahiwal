// Supabase Edge Function: notify-new-order (Deno)
//
// OPTIONAL restaurant counter notification for orders already saved in PostgreSQL.
// The primary customer flow is customer-initiated WhatsApp (`wa.me`) opened AFTER
// the order has been saved. This Edge Function can be wired to a Database Webhook
// on orders INSERT if the restaurant wants automatic push alerts via WhatsApp Cloud API.
//
// Secrets / env:
//   ORDER_WEBHOOK_SECRET          (required secret header x-webhook-secret)
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (injected by Supabase)
//   WHATSAPP_CLOUD_TOKEN          (optional — enables WhatsApp Cloud API push)
//   WHATSAPP_CLOUD_PHONE_NUMBER_ID(optional — sender phone number ID)
//   NOTIFY_WHATSAPP_TO            (defaults to restaurant WhatsApp from settings)

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const corsHeaders = {
  "Content-Type": "application/json"
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  const expectedSecret = Deno.env.get("ORDER_WEBHOOK_SECRET");
  const providedSecret = req.headers.get("x-webhook-secret");
  if (!expectedSecret || providedSecret !== expectedSecret) {
    return json({ error: "Unauthorized webhook request" }, 401);
  }

  let payload: Record<string, unknown>;
  try {
    payload = await req.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const record = (payload.record ?? {}) as Record<string, unknown>;
  const schemaName = Deno.env.get("RESTAURANT_DB_SCHEMA") || "public";

  if (payload.table && payload.table !== "orders") {
    return json({ skipped: true, reason: "Non-order table" });
  }

  const orderId = String(record.id ?? payload.orderId ?? "");
  if (!orderId) {
    return json({ error: "Missing order id in webhook payload" }, 400);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } }).schema(schemaName);

  const { data: order, error } = await admin
    .from("orders")
    .select("id, order_number, customer_name, order_type, total_pkr, created_at")
    .eq("id", orderId)
    .maybeSingle();

  if (error || !order) {
    return json({ error: "Order not found" }, 404);
  }

  const cloudToken = Deno.env.get("WHATSAPP_CLOUD_TOKEN");
  const phoneNumberId = Deno.env.get("WHATSAPP_CLOUD_PHONE_NUMBER_ID");

  if (!cloudToken || !phoneNumberId) {
    // Not an error: customer sends the WhatsApp message themselves in the default flow.
    return json({
      notified: false,
      orderNumber: order.order_number,
      reason: "WhatsApp Cloud API credentials are not configured; customer-initiated wa.me flow is active."
    });
  }

  const { data: settings } = await admin
    .from("restaurant_settings")
    .select("whatsapp_number")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  const to = (Deno.env.get("NOTIFY_WHATSAPP_TO") || settings?.whatsapp_number || "923196526413").replace(/\D/g, "");
  const bodyText = `New order ${order.order_number} (${order.order_type}) for ${order.customer_name} — total Rs. ${order.total_pkr}`;

  const waResponse = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cloudToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: { body: bodyText }
    })
  });

  if (!waResponse.ok) {
    const detail = await waResponse.text();
    console.error("WhatsApp Cloud API error:", detail);
    return json({ notified: false, error: "Failed to send WhatsApp notification" }, 502);
  }

  return json({ notified: true, orderNumber: order.order_number });
});
