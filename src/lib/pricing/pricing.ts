import { PORTION_LABELS } from "@/lib/constants/brand";

export type Portion = "half" | "full" | "single";

export interface PriceRow {
  portion: string;
  price_pkr: number;
  is_available?: boolean;
}

export interface SelectedOptionPrice {
  id: string;
  priceDeltaPkr: number;
}

/**
 * Formats integer PKR with thousands separators, e.g. 1150 -> "Rs. 1,150".
 * Throws on non-integer or negative values so floats can never sneak into money.
 */
export function formatPkr(amount: number): string {
  if (!Number.isInteger(amount) || amount < 0) {
    throw new Error(`Invalid PKR integer amount: ${amount}`);
  }
  return `Rs. ${amount.toLocaleString("en-US")}`;
}

export function portionLabel(portion: string): string {
  return PORTION_LABELS[portion] ?? portion;
}

export function getAvailablePrices<T extends PriceRow>(prices: T[]): T[] {
  return prices
    .filter((p) => p.is_available !== false && Number.isInteger(p.price_pkr) && p.price_pkr > 0)
    .slice()
    .sort((a, b) => portionOrder(a.portion) - portionOrder(b.portion));
}

export function portionOrder(portion: string): number {
  switch (portion) {
    case "half":
      return 0;
    case "full":
      return 1;
    case "single":
      return 2;
    default:
      return 3;
  }
}

export function findPortionPrice(
  prices: PriceRow[],
  portion: string
): PriceRow | undefined {
  return getAvailablePrices(prices).find((p) => p.portion === portion);
}

export function isValidPortionForItem(
  prices: PriceRow[],
  portion: string
): boolean {
  return Boolean(findPortionPrice(prices, portion));
}

export function getStartingPrice(prices: PriceRow[]): number | null {
  const available = getAvailablePrices(prices);
  if (available.length === 0) return null;
  return Math.min(...available.map((p) => p.price_pkr));
}

export function getOptionsDelta(options: SelectedOptionPrice[]): number {
  return options.reduce((sum, opt) => {
    if (!Number.isInteger(opt.priceDeltaPkr) || opt.priceDeltaPkr < 0) {
      throw new Error("Invalid option price delta");
    }
    return sum + opt.priceDeltaPkr;
  }, 0);
}

export function computeUnitPrice(
  basePortionPricePkr: number,
  selectedOptions: SelectedOptionPrice[] = []
): number {
  if (!Number.isInteger(basePortionPricePkr) || basePortionPricePkr <= 0) {
    throw new Error("Unit portion price must be a positive integer");
  }
  const unit = basePortionPricePkr + getOptionsDelta(selectedOptions);
  if (!Number.isSafeInteger(unit)) throw new Error("Unit price overflow");
  return unit;
}

export function computeLineTotal(
  unitPricePkr: number,
  quantity: number
): number {
  if (!Number.isInteger(unitPricePkr) || unitPricePkr < 0) {
    throw new Error("Unit price must be a non-negative integer");
  }
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
    throw new Error("Quantity must be an integer between 1 and 50");
  }
  const total = unitPricePkr * quantity;
  if (!Number.isSafeInteger(total)) throw new Error("Line total overflow");
  return total;
}

export function computeOrderTotals(params: {
  subtotalPkr: number;
  orderType: "delivery" | "takeaway" | "dine_in";
  deliveryFeePkr: number | null;
  deliveryEnabled?: boolean;
}): { subtotalPkr: number; deliveryFeePkr: number | null; totalPkr: number } {
  const { subtotalPkr, orderType, deliveryFeePkr } = params;
  if (!Number.isInteger(subtotalPkr) || subtotalPkr < 0) {
    throw new Error("Subtotal must be a non-negative integer");
  }
  const fee =
    orderType === "delivery"
      ? deliveryFeePkr === null
        ? null
        : deliveryFeePkr
      : 0;
  if (fee !== null && (!Number.isInteger(fee) || fee < 0)) {
    throw new Error("Delivery fee must be null or a non-negative integer");
  }
  const totalPkr = subtotalPkr + (fee ?? 0);
  if (!Number.isSafeInteger(totalPkr)) throw new Error("Order total overflow");
  return { subtotalPkr, deliveryFeePkr: fee, totalPkr };
}

/** Formats delivery fee label without ever inventing a fee. */
export function formatDeliveryFeeLabel(
  orderType: "delivery" | "takeaway" | "dine_in",
  deliveryFeePkr: number | null
): string {
  if (orderType !== "delivery") return "Rs. 0";
  if (deliveryFeePkr === null) return "Confirmed on WhatsApp";
  return formatPkr(deliveryFeePkr);
}
