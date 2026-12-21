import { NextResponse } from "next/server";
import { createOrderApiSchema } from "@/lib/validations/schemas";
import { createAdminClient } from "@/lib/supabase/admin";
import { getClientIp, checkRateLimit } from "@/lib/rate-limit";
import { buildWhatsAppMessage, buildWhatsAppUrl } from "@/lib/whatsapp/message";
import { BRAND } from "@/lib/constants/brand";
import { normalizePakistaniPhone } from "@/lib/utils";
import type { SavedOrderResponse } from "@/types/order";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`api-order:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many order requests. Please wait a moment and try again." },
      { status: 429 }
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = createOrderApiSchema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json(
      {
        error: issue?.message || "Please check your order details.",
        field: issue?.path?.join(".") || undefined
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const phone = normalizePakistaniPhone(data.customerPhone);

  try {
    const supabase = createAdminClient();

    const { data: settings, error: settingsError } = await supabase
      .from("restaurant_settings")
      .select("whatsapp_number, delivery_enabled, minimum_order_pkr, delivery_fee_pkr")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (settingsError || !settings) {
      return NextResponse.json(
        { error: "Ordering is temporarily unavailable. Please try again later or call us." },
        { status: 503 }
      );
    }

    const whatsappNumber = String(settings.whatsapp_number || BRAND.whatsappNumber);

    // Atomic database transaction: create_order re-reads prices & availability,
    // enforces minimum order and rate limits, snapshots items and creates AZ-XXXXXX.
    const { data: rpcData, error: rpcError } = await supabase.rpc("create_order", {
      p_customer: {
        customer_name: data.customerName.trim(),
        customer_phone: phone,
        order_type: data.orderType,
        delivery_address: data.orderType === "delivery" ? (data.deliveryAddress || "").trim() : null,
        delivery_area: data.orderType === "delivery" ? (data.deliveryArea || "").trim() : null,
        delivery_instructions:
          data.orderType === "delivery" ? (data.deliveryInstructions || "").trim() : null,
        customer_notes: (data.customerNotes || "").trim()
      },
      p_items: data.items.map((it) => ({
        menu_item_id: it.menuItemId,
        portion: it.portion,
        quantity: it.quantity,
        instructions: it.instructions || "",
        option_ids: it.optionIds || []
      })),
      p_client_ip: ip
    });

    if (rpcError) {
      const msg = rpcError.message || "Could not place order.";
      const friendly = msg.replace(/^.*?: /, "");
      return NextResponse.json(
        { error: friendly || "Could not place order. Please try again." },
        { status: 400 }
      );
    }

    const order = {
      orderId: String(rpcData.orderId),
      orderNumber: String(rpcData.orderNumber),
      orderType: rpcData.orderType as SavedOrderResponse["order"]["orderType"],
      subtotalPkr: Number(rpcData.subtotalPkr),
      deliveryFeePkr:
        rpcData.deliveryFeePkr === null || rpcData.deliveryFeePkr === undefined
          ? null
          : Number(rpcData.deliveryFeePkr),
      totalPkr: Number(rpcData.totalPkr),
      items: ((rpcData.items || []) as Array<Record<string, unknown>>).map(
        (rawIt: Record<string, unknown>) => ({
          menuItemId: String(rawIt.menuItemId ?? ""),
          nameEn: String(rawIt.nameEn ?? ""),
          nameUr: String(rawIt.nameUr ?? ""),
          portion: String(rawIt.portion ?? "single") as SavedOrderResponse["order"]["items"][number]["portion"],
          unitPricePkr: Number(rawIt.unitPricePkr ?? 0),
          quantity: Number(rawIt.quantity ?? 1),
          lineTotalPkr: Number(rawIt.lineTotalPkr ?? 0),
          specialInstructions: String(rawIt.specialInstructions || ""),
          selectedOptions: Array.isArray(rawIt.selectedOptions)
            ? (rawIt.selectedOptions as Array<{ id?: string; group: string; name: string; price_delta_pkr?: number }>)
            : []
        })
      )
    };

    const customerNotes = (data.customerNotes || "").trim();
    const whatsappMessage = buildWhatsAppMessage({
      orderNumber: order.orderNumber,
      customerName: data.customerName.trim(),
      customerPhone: phone,
      orderType: order.orderType,
      deliveryAddress: data.orderType === "delivery" ? (data.deliveryAddress || "").trim() : null,
      deliveryArea: data.orderType === "delivery" ? (data.deliveryArea || "").trim() : null,
      deliveryInstructions:
        data.orderType === "delivery" ? (data.deliveryInstructions || "").trim() : null,
      customerNotes: customerNotes || null,
      subtotalPkr: order.subtotalPkr,
      deliveryFeePkr: order.deliveryFeePkr,
      totalPkr: order.totalPkr,
      items: order.items.map((it) => ({
        nameEn: it.nameEn,
        portion: it.portion,
        unitPricePkr: it.unitPricePkr,
        quantity: it.quantity,
        specialInstructions: it.specialInstructions,
        selectedOptions: (it.selectedOptions || []).map((o) => ({
          group: o.group,
          name: o.name
        }))
      }))
    });

    const whatsappUrl = buildWhatsAppUrl(whatsappNumber, whatsappMessage);
    const responseBody: SavedOrderResponse = { order, whatsappMessage, whatsappUrl };

    return NextResponse.json(responseBody, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Could not connect to the restaurant order system. Please try again." },
      { status: 500 }
    );
  }
}
