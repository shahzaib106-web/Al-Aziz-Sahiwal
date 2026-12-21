import { describe, test, expect } from "vitest";
import { buildWhatsAppMessage, buildWhatsAppUrl } from "@/lib/whatsapp/message";
import {
  computeLineTotal,
  computeOrderTotals,
  computeUnitPrice,
  formatPkr,
  getAvailablePrices,
  getStartingPrice,
  isValidPortionForItem,
  portionLabel
} from "@/lib/pricing/pricing";
import { makeCheckoutFormSchema } from "@/lib/validations/schemas";
import { validateImageBytes } from "@/lib/validations/upload";
import { normalizePakistaniPhone } from "@/lib/utils";

describe("S01–S04 Unit Scenarios", () => {
  test("S01 WhatsApp format matches exact contract, NULL fee wording and URL encoding", () => {
    const msg = buildWhatsAppMessage({
      orderNumber: "AZ-123456",
      customerName: "Bilal Ahmed",
      customerPhone: "03001234567",
      orderType: "delivery",
      deliveryAddress: "House 12, Street 5, Sahiwal",
      deliveryArea: "Farid Town",
      deliveryInstructions: "Ring the bell",
      customerNotes: "Please call on arrival",
      subtotalPkr: 2700,
      deliveryFeePkr: null,
      totalPkr: 2700,
      items: [
        {
          nameEn: "Special Desi Murgh Karahi",
          portion: "half",
          unitPricePkr: 1900,
          quantity: 1,
          specialInstructions: "Less spicy"
        },
        {
          nameEn: "Chicken Biryani",
          portion: "single",
          unitPricePkr: 800,
          quantity: 1,
          specialInstructions: null
        }
      ]
    });

    expect(msg.startsWith("AL AZIZ RESTAURANT SAHIWAL\n\nNew Customer Order\n\nOrder Reference: AZ-123456")).toBe(true);
    expect(msg).toContain("Customer Name: Bilal Ahmed");
    expect(msg).toContain("Customer Phone: 03001234567");
    expect(msg).toContain("Order Type: Delivery");
    expect(msg).toContain("Delivery Address: House 12, Street 5, Sahiwal");
    expect(msg).toContain("\n\nORDER DETAILS:\n\n1. Special Desi Murgh Karahi");
    expect(msg).toContain("Portion: Half\nQuantity: 1\nPrice: Rs. 1,900\nInstructions: Less spicy");
    expect(msg).toContain("2. Chicken Biryani\nPortion: Single\nQuantity: 1\nPrice: Rs. 800\nInstructions: None");
    expect(msg).toContain("Subtotal: Rs. 2,700");
    expect(msg).toContain("Delivery Charges: To be confirmed on WhatsApp");
    expect(msg).toContain("Additional Instructions: Please call on arrival");
    expect(msg.endsWith("Please confirm this order.")).toBe(true);
    expect(msg).not.toContain("undefined");
    expect(msg).not.toContain("null");

    const url = buildWhatsAppUrl("923196526413", msg);
    expect(url.startsWith("https://wa.me/923196526413?text=")).toBe(true);
    expect(decodeURIComponent(url.split("text=")[1])).toBe(msg);

    // Fixed fee configured in admin -> shows exact PKR fee instead of confirmation text
    const withFee = buildWhatsAppMessage({
      orderNumber: "AZ-654321",
      customerName: "Ali",
      customerPhone: "03111234567",
      orderType: "delivery",
      deliveryAddress: "Multan Road Sahiwal",
      subtotalPkr: 1000,
      deliveryFeePkr: 150,
      totalPkr: 1150,
      items: [{ nameEn: "Special Kheer", portion: "single", unitPricePkr: 1000, quantity: 1 }]
    });
    expect(withFee).toContain("Delivery Charges: Rs. 150");
    expect(withFee).toContain("Total Amount: Rs. 1,150");
    expect(withFee).toContain("Additional Instructions: None");

    // Takeaway never includes delivery address block
    const takeaway = buildWhatsAppMessage({
      orderNumber: "AZ-111222",
      customerName: "Sara",
      customerPhone: "03221234567",
      orderType: "takeaway",
      deliveryAddress: "Should not appear",
      subtotalPkr: 800,
      deliveryFeePkr: null,
      totalPkr: 800,
      items: [{ nameEn: "Chicken Biryani", portion: "single", unitPricePkr: 800, quantity: 1 }]
    });
    expect(takeaway).not.toContain("Delivery Address:");
    expect(takeaway).toContain("Order Type: Takeaway");
    expect(takeaway).toContain("Delivery Charges: Rs. 0");
  });

  test("S02 Pricing math enforces integer PKR, real portion types and quantity bounds", () => {
    const halfFull = [
      { portion: "full", price_pkr: 3700, is_available: true },
      { portion: "half", price_pkr: 1900, is_available: true },
      { portion: "half", price_pkr: 9999, is_available: false } // disabled row must be excluded
    ];
    const single = [{ portion: "single", price_pkr: 800, is_available: true }];

    expect(getAvailablePrices(halfFull).map((p) => `${p.portion}:${p.price_pkr}`)).toEqual([
      "half:1900",
      "full:3700"
    ]);
    expect(isValidPortionForItem(halfFull, "half")).toBe(true);
    expect(isValidPortionForItem(halfFull, "full")).toBe(true);
    expect(isValidPortionForItem(halfFull, "single")).toBe(false); // Never invent Single on Half/Full
    expect(isValidPortionForItem(single, "single")).toBe(true);
    expect(isValidPortionForItem(single, "half")).toBe(false); // Never invent Half on Single items
    expect(getStartingPrice(single)).toBe(800);
    expect(portionLabel("half")).toBe("Half");
    expect(portionLabel("full")).toBe("Full");
    expect(portionLabel("single")).toBe("Single");

    expect(computeUnitPrice(1900)).toBe(1900);
    expect(computeLineTotal(1900, 3)).toBe(5700);
    expect(() => computeLineTotal(1900, 0)).toThrow();
    expect(() => computeLineTotal(1900, 51)).toThrow();
    expect(() => computeLineTotal(19.5, 2)).toThrow();
    expect(() => formatPkr(10.5)).toThrow();
    expect(formatPkr(4300)).toBe("Rs. 4,300");

    const nullFee = computeOrderTotals({ subtotalPkr: 800, orderType: "delivery", deliveryFeePkr: null });
    expect(nullFee).toEqual({ subtotalPkr: 800, deliveryFeePkr: null, totalPkr: 800 });
    const setFee = computeOrderTotals({ subtotalPkr: 800, orderType: "delivery", deliveryFeePkr: 120 });
    expect(setFee).toEqual({ subtotalPkr: 800, deliveryFeePkr: 120, totalPkr: 920 });
    const takeaway = computeOrderTotals({ subtotalPkr: 800, orderType: "takeaway", deliveryFeePkr: 120 });
    expect(takeaway).toEqual({ subtotalPkr: 800, deliveryFeePkr: 0, totalPkr: 800 });
  });

  test("S03 Checkout Zod schema requires delivery address (>=8 chars) only for delivery and validates 03 phone", () => {
    const schema = makeCheckoutFormSchema(true);
    const base = {
      customerName: "Usman Tariq",
      customerPhone: "0319-6526413",
      deliveryArea: "",
      deliveryInstructions: "",
      customerNotes: ""
    };

    expect(schema.safeParse({ ...base, orderType: "delivery", deliveryAddress: "Short" }).success).toBe(false);
    expect(schema.safeParse({ ...base, orderType: "delivery", deliveryAddress: "House 99, Sahiwal" }).success).toBe(true);
    expect(schema.safeParse({ ...base, orderType: "takeaway", deliveryAddress: "" }).success).toBe(true);
    expect(schema.safeParse({ ...base, orderType: "dine_in", deliveryAddress: "" }).success).toBe(true);

    for (const badPhone of ["12345", "02112345678", "03001234", "abc"]) {
      expect(schema.safeParse({ ...base, customerPhone: badPhone, orderType: "takeaway", deliveryAddress: "" }).success).toBe(false);
    }
    expect(normalizePakistaniPhone("+92 319 6526413")).toBe("03196526413");
    expect(normalizePakistaniPhone("0092 300 1234567")).toBe("03001234567");
    expect(schema.safeParse({ ...base, customerName: "A", orderType: "takeaway", deliveryAddress: "" }).success).toBe(false);

    // Delivery disabled in settings -> delivery orders blocked
    const disabledDelivery = makeCheckoutFormSchema(false);
    expect(disabledDelivery.safeParse({ ...base, orderType: "delivery", deliveryAddress: "House 99, Sahiwal" }).success).toBe(false);
  });

  test("S04 Upload validation checks real file bytes and <=5MB limit (JPG, PNG, WebP only)", () => {
    // Valid 1x1 PNG header bytes (first 16 bytes suffice for signature validation)
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52]);
    expect(validateImageBytes(png.length, "image/png", png).ok).toBe(true);

    const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
    expect(validateImageBytes(jpg.length, "image/jpeg", jpg).ok).toBe(true);

    const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]);
    expect(validateImageBytes(webp.length, "image/webp", webp).ok).toBe(true);

    // Exactly 5 MB allowed, 5 MB + 1 byte rejected
    const exactFiveMb = new Uint8Array(5 * 1024 * 1024);
    exactFiveMb.set(png);
    expect(validateImageBytes(exactFiveMb.length, "image/png", exactFiveMb).ok).toBe(true);

    const tooLarge = new Uint8Array(5 * 1024 * 1024 + 1);
    tooLarge.set(png);
    expect(validateImageBytes(tooLarge.length, "image/png", tooLarge).ok).toBe(false);

    // Spoofed MIME type on a shell script / text file must be rejected
    const scriptBytes = new TextEncoder().encode("#!/bin/sh\nrm -rf /tmp/x\n");
    expect(validateImageBytes(scriptBytes.length, "image/png", scriptBytes).ok).toBe(false);

    // GIF and SVG are not in the allowed list
    const gif = new TextEncoder().encode("GIF89a....");
    expect(validateImageBytes(gif.length, "image/gif", gif).ok).toBe(false);
    expect(validateImageBytes(0, "image/png", new Uint8Array(0)).ok).toBe(false);
  });
});
