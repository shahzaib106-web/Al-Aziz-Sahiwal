import { z } from "zod";
import { isValidPakistaniMobile } from "@/lib/utils";

export const portionSchema = z.enum(["half", "full", "single"]);
export const orderTypeSchema = z.enum(["delivery", "takeaway", "dine_in"]);
export const orderStatusSchema = z.enum([
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "out_for_delivery",
  "completed",
  "cancelled"
]);

export interface CheckoutFormValues {
  customerName: string;
  customerPhone: string;
  orderType: "delivery" | "takeaway" | "dine_in";
  deliveryAddress: string;
  deliveryArea: string;
  deliveryInstructions: string;
  customerNotes: string;
}

export function makeCheckoutFormSchema(deliveryEnabled = true): z.ZodType<CheckoutFormValues> {
  return z
    .object({
      customerName: z
        .string()
        .trim()
        .min(2, "Customer name must be at least 2 characters")
        .max(100, "Customer name must be under 100 characters"),
      customerPhone: z
        .string()
        .trim()
        .refine(
          (v) => isValidPakistaniMobile(v),
          "Enter a valid Pakistani mobile number (03XX-XXXXXXX)"
        ),
      orderType: orderTypeSchema,
      deliveryAddress: z.string().max(400, "Address is too long"),
      deliveryArea: z.string().max(120, "Area name is too long"),
      deliveryInstructions: z.string().max(500, "Delivery instructions are too long"),
      customerNotes: z.string().max(1000, "Notes must be under 1000 characters")
    })
    .superRefine((value, ctx) => {
      if (value.orderType === "delivery") {
        if (value.deliveryAddress.trim().length < 8) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["deliveryAddress"],
            message: "Please enter your complete delivery address (at least 8 characters)"
          });
        }
        if (!deliveryEnabled) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["orderType"],
            message: "Home delivery is currently unavailable. Please choose takeaway or dine in."
          });
        }
      }
    });
}

export const checkoutFormSchema = makeCheckoutFormSchema(true);

const apiOrderItemSchema = z.object({
  menuItemId: z.string().uuid("Invalid dish ID"),
  portion: portionSchema,
  quantity: z.number().int("Quantity must be a whole number").min(1).max(50),
  instructions: z.string().max(500).optional(),
  optionIds: z.array(z.string().uuid()).max(20).optional()
});

// Note: intentionally uses Zod's default key stripping (not .strict()) so any
// client-submitted price fields are discarded and recomputed from Supabase.
export const createOrderApiSchema = z
  .object({
    customerName: z.string().trim().min(2, "Customer name must be at least 2 characters").max(100),
    customerPhone: z
      .string()
      .trim()
      .refine((v) => isValidPakistaniMobile(v), "Enter a valid Pakistani mobile number (03XX-XXXXXXX)"),
    orderType: orderTypeSchema,
    deliveryAddress: z.string().max(400).optional(),
    deliveryArea: z.string().max(120).optional(),
    deliveryInstructions: z.string().max(500).optional(),
    customerNotes: z.string().max(1000).optional(),
    items: z.array(apiOrderItemSchema).min(1, "Your cart is empty").max(60)
  })
  .superRefine((value, ctx) => {
    if (value.orderType === "delivery") {
      if ((value.deliveryAddress || "").trim().length < 8) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["deliveryAddress"],
          message: "Please enter your complete delivery address"
        });
      }
    }
  });

export type CreateOrderApiInput = z.infer<typeof createOrderApiSchema>;

export const categoryInputSchema = z.object({
  nameEn: z.string().trim().min(1, "English name is required").max(120),
  nameUr: z.string().trim().min(1, "Urdu name is required").max(120),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug may only use lowercase letters, numbers and hyphens"),
  description: z.string().max(500).optional().default(""),
  sortOrder: z.number().int().min(0).max(100000),
  isActive: z.boolean()
});

export type CategoryInput = z.infer<typeof categoryInputSchema>;

export const priceInputSchema = z.object({
  portion: portionSchema,
  pricePkr: z.number().int("Price must be a whole number of rupees").min(1).max(10000000),
  isAvailable: z.boolean()
});

export const menuItemInputSchema = z.object({
  categoryId: z.string().uuid("Choose a valid category"),
  nameEn: z.string().trim().min(1, "English name is required").max(160),
  nameUr: z.string().trim().min(1, "Urdu name is required").max(160),
  description: z.string().max(2000),
  imagePath: z.string().trim().min(1, "Dish image is required").max(1000),
  isAvailable: z.boolean(),
  isFeatured: z.boolean(),
  sortOrder: z.number().int().min(0).max(100000),
  badge: z.string().trim().max(40).nullable().optional(),
  prices: z.array(priceInputSchema).min(1, "Add at least one portion price").max(3)
});

export type MenuItemInput = z.infer<typeof menuItemInputSchema>;

export const settingsInputSchema = z.object({
  phonePrimary: z.string().trim().min(10).max(30),
  phoneSecondary: z.string().trim().max(30).nullable().optional(),
  whatsappNumber: z
    .string()
    .transform((v) => v.replace(/\D/g, "").replace(/^0/, "92"))
    .refine((v) => /^92[0-9]{10}$/.test(v), "Enter a valid WhatsApp number such as 923196526413"),
  address: z.string().trim().min(5).max(300),
  openingHours: z.string().trim().min(3).max(200),
  deliveryEnabled: z.boolean(),
  deliveryFeePkr: z.number().int().min(0).max(1000000).nullable(),
  minimumOrderPkr: z.number().int().min(0).max(100000000)
});

export type SettingsInput = z.infer<typeof settingsInputSchema>;

export const staffInputSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
  role: z.enum(["admin", "staff"])
});

export const menuItemOptionInputSchema = z.object({
  optionGroup: z.string().trim().min(1, "Option group is required (e.g. Extra Add-ons)").max(80),
  optionName: z.string().trim().min(1, "Option name is required").max(120),
  priceDeltaPkr: z
    .number()
    .int("Extra price must be a whole number of rupees")
    .min(0, "Extra price cannot be negative")
    .max(1000000),
  isRequired: z.boolean(),
  isActive: z.boolean()
});

export type MenuItemOptionInput = z.infer<typeof menuItemOptionInputSchema>;
