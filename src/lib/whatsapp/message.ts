import { BRAND, ORDER_TYPE_LABELS, PORTION_LABELS } from "@/lib/constants/brand";
import { formatPkr } from "@/lib/pricing/pricing";

export interface WhatsAppOrderItem {
  nameEn: string;
  nameUr?: string;
  portion: string;
  unitPricePkr: number;
  quantity: number;
  lineTotalPkr?: number;
  specialInstructions?: string | null;
  selectedOptions?: Array<{ group?: string; name: string; priceDeltaPkr?: number; price_delta_pkr?: number }>;
}

export interface WhatsAppOrderInput {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  orderType: "delivery" | "takeaway" | "dine_in";
  deliveryAddress?: string | null;
  deliveryArea?: string | null;
  deliveryInstructions?: string | null;
  customerNotes?: string | null;
  subtotalPkr: number;
  deliveryFeePkr: number | null;
  totalPkr: number;
  items: WhatsAppOrderItem[];
}

export function buildWhatsAppMessage(input: WhatsAppOrderInput): string {
  const lines: string[] = [
    "AL AZIZ RESTAURANT SAHIWAL",
    "",
    "New Customer Order",
    "",
    `Order Reference: ${input.orderNumber}`,
    "",
    `Customer Name: ${input.customerName}`,
    `Customer Phone: ${input.customerPhone}`,
    "",
    `Order Type: ${ORDER_TYPE_LABELS[input.orderType] ?? input.orderType}`
  ];

  if (input.orderType === "delivery") {
    lines.push("", `Delivery Address: ${input.deliveryAddress || ""}`);
    if (input.deliveryArea && input.deliveryArea.trim()) {
      lines.push(`Area / Locality: ${input.deliveryArea.trim()}`);
    }
    if (input.deliveryInstructions && input.deliveryInstructions.trim()) {
      lines.push(`Delivery Notes: ${input.deliveryInstructions.trim()}`);
    }
  }

  lines.push("", "ORDER DETAILS:", "");

  const itemBlocks = input.items.map((item, index) => {
    const block = [
      `${index + 1}. ${item.nameEn}`,
      `Portion: ${PORTION_LABELS[item.portion] ?? item.portion}`,
      `Quantity: ${item.quantity}`,
      `Price: ${formatPkr(item.unitPricePkr)}`,
      `Instructions: ${item.specialInstructions?.trim() ? item.specialInstructions.trim() : "None"}`
    ];
    if (item.selectedOptions && item.selectedOptions.length > 0) {
      block.push(
        `Options: ${item.selectedOptions.map((o) => o.name).join(", ")}`
      );
    }
    return block.join("\n");
  });

  lines.push(itemBlocks.join("\n\n"));
  lines.push("", `Subtotal: ${formatPkr(input.subtotalPkr)}`);

  const feeLabel =
    input.orderType === "delivery"
      ? input.deliveryFeePkr === null
        ? "To be confirmed on WhatsApp"
        : formatPkr(input.deliveryFeePkr)
      : "Rs. 0";
  lines.push(`Delivery Charges: ${feeLabel}`);

  if (input.orderType === "delivery" && input.deliveryFeePkr === null) {
    lines.push(`Total Amount: ${formatPkr(input.totalPkr)} (delivery charges to be confirmed on WhatsApp)`);
  } else {
    lines.push(`Total Amount: ${formatPkr(input.totalPkr)}`);
  }

  lines.push(
    "",
    `Additional Instructions: ${
      input.customerNotes && input.customerNotes.trim() ? input.customerNotes.trim() : "None"
    }`,
    "",
    "Please confirm this order."
  );

  return lines.join("\n");
}

export function buildWhatsAppUrl(whatsappNumber: string, message: string): string {
  let digits = whatsappNumber.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = `92${digits.slice(1)}`;
  if (!digits) digits = BRAND.whatsappNumber;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
