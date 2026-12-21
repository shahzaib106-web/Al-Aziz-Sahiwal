"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, getSessionContext } from "@/lib/supabase/auth";
import {
  categoryInputSchema,
  menuItemInputSchema,
  orderStatusSchema,
  settingsInputSchema,
  staffInputSchema,
  menuItemOptionInputSchema,
  type CategoryInput,
  type MenuItemInput,
  type MenuItemOptionInput,
  type SettingsInput
} from "@/lib/validations/schemas";
import { normalizePakistaniPhone } from "@/lib/utils";
import { createAdminClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/utils";

export interface ActionResult {
  ok: boolean;
  error?: string;
  id?: string;
}

function revalidatePublicMenu() {
  revalidatePath("/", "page");
  revalidatePath("/menu", "page");
  revalidatePath("/admin/menu", "page");
  revalidatePath("/admin/categories", "page");
  revalidatePath("/admin/orders", "page");
  revalidatePath("/admin/settings", "page");
  revalidatePath("/admin", "page");
}

function extractDbError(err: { message?: string } | null | undefined): string {
  if (!err?.message) return "Something went wrong saving changes.";
  const msg = err.message;
  if (msg.includes("foreign key")) {
    return "Cannot delete because related records still reference this item. Try deactivating it instead.";
  }
  if (msg.includes("duplicate key")) {
    return "An item with that slug or name already exists.";
  }
  return msg;
}

// ---------------- Categories ----------------

export async function saveCategoryAction(
  input: CategoryInput,
  categoryId?: string
): Promise<ActionResult> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, error: "Only administrators can manage categories." };

  const parsed = categoryInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || "Invalid category details." };
  }
  const data = parsed.data;

  const payload = {
    name_en: data.nameEn,
    name_ur: data.nameUr,
    slug: data.slug || slugify(data.nameEn),
    description: data.description || "",
    sort_order: data.sortOrder,
    is_active: data.isActive
  };

  const query = categoryId
    ? ctx.supabase.from("menu_categories").update(payload).eq("id", categoryId).select("id").single()
    : ctx.supabase.from("menu_categories").insert(payload).select("id").single();

  const { data: saved, error } = await query;
  if (error) return { ok: false, error: extractDbError(error) };

  // Audit log written by DB trigger trg_audit_categories (admin_audit_logs).
  revalidatePublicMenu();
  return { ok: true, id: saved?.id };
}

export async function deleteCategoryAction(categoryId: string): Promise<ActionResult> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, error: "Only administrators can delete categories." };
  const { error } = await ctx.supabase.from("menu_categories").delete().eq("id", categoryId);
  if (error) return { ok: false, error: extractDbError(error) };
  revalidatePublicMenu();
  return { ok: true };
}

export async function toggleCategoryActiveAction(
  categoryId: string,
  isActive: boolean
): Promise<ActionResult> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, error: "Only administrators can update categories." };
  const { error } = await ctx.supabase
    .from("menu_categories")
    .update({ is_active: isActive })
    .eq("id", categoryId);
  if (error) return { ok: false, error: extractDbError(error) };
  revalidatePublicMenu();
  return { ok: true };
}

// ---------------- Menu Items & Prices ----------------

export async function saveMenuItemAction(
  input: MenuItemInput,
  itemId?: string
): Promise<ActionResult> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, error: "Only administrators can manage menu items." };

  const parsed = menuItemInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || "Invalid dish details." };
  }
  const data = parsed.data;

  // Never allow mixing single-price portions with Half/Full portions on the same dish.
  const portionNames = new Set(data.prices.map((p) => p.portion));
  if (portionNames.has("single") && (portionNames.has("half") || portionNames.has("full"))) {
    return {
      ok: false,
      error: "A dish must use either Single portion or Half/Full portions — not both."
    };
  }

  // Verify category exists.
  const { data: cat } = await ctx.supabase
    .from("menu_categories")
    .select("id")
    .eq("id", data.categoryId)
    .maybeSingle();
  if (!cat) return { ok: false, error: "Choose a valid category for this dish." };

  const payload = {
    category_id: data.categoryId,
    name_en: data.nameEn,
    name_ur: data.nameUr,
    description: data.description || "",
    image_path: data.imagePath,
    is_available: data.isAvailable,
    is_featured: data.isFeatured,
    sort_order: data.sortOrder,
    badge: data.badge?.trim() || null
  };

  let savedId = itemId || "";
  if (itemId) {
    const { error } = await ctx.supabase.from("menu_items").update(payload).eq("id", itemId);
    if (error) return { ok: false, error: extractDbError(error) };
  } else {
    const { data: inserted, error } = await ctx.supabase
      .from("menu_items")
      .insert(payload)
      .select("id")
      .single();
    if (error) return { ok: false, error: extractDbError(error) };
    savedId = inserted.id as string;
  }

  // Replace portion prices with exactly the configured portion(s).
  const { error: delErr } = await ctx.supabase
    .from("menu_item_prices")
    .delete()
    .eq("menu_item_id", savedId);
  if (delErr) return { ok: false, error: extractDbError(delErr) };

  const { error: insErr } = await ctx.supabase.from("menu_item_prices").insert(
    data.prices.map((p) => ({
      menu_item_id: savedId,
      portion: p.portion,
      price_pkr: p.pricePkr,
      is_available: p.isAvailable
    }))
  );
  if (insErr) return { ok: false, error: extractDbError(insErr) };

  revalidatePublicMenu();
  return { ok: true, id: savedId };
}

export async function toggleMenuItemAvailabilityAction(
  itemId: string,
  isAvailable: boolean
): Promise<ActionResult> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, error: "Only administrators can update dishes." };
  const { error } = await ctx.supabase
    .from("menu_items")
    .update({ is_available: isAvailable })
    .eq("id", itemId);
  if (error) return { ok: false, error: extractDbError(error) };
  revalidatePublicMenu();
  return { ok: true };
}

export async function deleteMenuItemAction(itemId: string): Promise<ActionResult> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, error: "Only administrators can delete dishes." };
  const { error } = await ctx.supabase.from("menu_items").delete().eq("id", itemId);
  if (error) return { ok: false, error: extractDbError(error) };
  revalidatePublicMenu();
  return { ok: true };
}

// ---------------- Orders ----------------

export async function updateOrderStatusAction(
  orderId: string,
  status: string
): Promise<ActionResult> {
  const ctx = await getSessionContext();
  if (!ctx || !ctx.profile || !["admin", "staff"].includes(ctx.profile.role)) {
    return { ok: false, error: "You are not signed in as restaurant staff." };
  }
  const parsed = orderStatusSchema.safeParse(status);
  if (!parsed.success) return { ok: false, error: "Choose a valid order status." };

  if (ctx.profile.role === "staff" && parsed.data === "cancelled") {
    return { ok: false, error: "Staff members cannot cancel orders. Ask an administrator." };
  }

  const updates: Record<string, unknown> = { status: parsed.data };
  if (ctx.profile.role === "staff" && parsed.data !== "cancelled") {
    // Staff can claim unassigned orders for themselves; guard trigger enforces this too.
    const { data: cur } = await ctx.supabase
      .from("orders")
      .select("assigned_to")
      .eq("id", orderId)
      .maybeSingle();
    if (cur && !cur.assigned_to) updates.assigned_to = ctx.user.id;
  }

  const { data: updated, error } = await ctx.supabase
    .from("orders")
    .update(updates)
    .eq("id", orderId)
    .select("id")
    .maybeSingle();

  if (error) return { ok: false, error: extractDbError(error) };
  if (!updated) {
    return {
      ok: false,
      error:
        "Order was not updated — it may be assigned to another staff member or outside your permissions."
    };
  }

  // Audit log inserted by trg_audit_orders (action = order_status_changed on status change).
  revalidatePath("/admin/orders");
  revalidatePath("/admin");
  return { ok: true, id: orderId };
}

// ---------------- Settings ----------------

export async function updateSettingsAction(input: SettingsInput): Promise<ActionResult> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, error: "Only administrators can update restaurant settings." };

  const parsed = settingsInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || "Invalid restaurant settings." };
  }
  const d = parsed.data;

  const phonePrimary = normalizePakistaniPhone(d.phonePrimary);
  const phoneSecondary = d.phoneSecondary ? normalizePakistaniPhone(d.phoneSecondary) : null;

  const { data: existing, error: fetchErr } = await ctx.supabase
    .from("restaurant_settings")
    .select("id")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (fetchErr) return { ok: false, error: extractDbError(fetchErr) };

  const payload = {
    phone_primary: d.phonePrimary.startsWith("+") ? d.phonePrimary : `+92${phonePrimary.slice(1)}`,
    phone_secondary: phoneSecondary ? `+92${phoneSecondary.slice(1)}` : null,
    whatsapp_number: d.whatsappNumber,
    address: d.address,
    opening_hours: d.openingHours,
    delivery_enabled: d.deliveryEnabled,
    delivery_fee_pkr: d.deliveryEnabled ? d.deliveryFeePkr : null,
    minimum_order_pkr: d.minimumOrderPkr
  };

  const { error } = existing?.id
    ? await ctx.supabase.from("restaurant_settings").update(payload).eq("id", existing.id)
    : await ctx.supabase.from("restaurant_settings").insert(payload);

  if (error) return { ok: false, error: extractDbError(error) };

  revalidatePublicMenu();
  revalidatePath("/visit");
  revalidatePath("/checkout");
  return { ok: true };
}

// ---------------- Staff Roles ----------------

export async function createStaffAccountAction(input: {
  fullName: string;
  email: string;
  password: string;
  role: "admin" | "staff";
}): Promise<ActionResult> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, error: "Only administrators can manage staff roles." };
  const parsed = staffInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || "Invalid staff details." };
  }
  const d = parsed.data;

  try {
    const adminClient = createAdminClient();
    // Auth admin client operates on the project's shared auth — create a dedicated
    // restaurant staff account (never touches existing accounts).
    const { data: created, error: authErr } = await adminClient.auth.admin.createUser({
      email: d.email.toLowerCase().trim(),
      password: d.password,
      email_confirm: true,
      user_metadata: { full_name: d.fullName, app_only: "al_aziz" }
    });
    if (authErr || !created.user) {
      return { ok: false, error: authErr?.message || "Could not create staff login." };
    }

    const { error: profErr } = await adminClient
      .from("profiles")
      .insert({ id: created.user.id, full_name: d.fullName, role: d.role });
    if (profErr) {
      // Roll back only the brand-new Auth user we just created so no orphan login remains.
      try {
        await adminClient.auth.admin.deleteUser(created.user.id);
      } catch {
        // ignore rollback failure; return original profile error below
      }
      return { ok: false, error: extractDbError(profErr) };
    }

    revalidatePath("/admin");
    revalidatePath("/admin/staff");
    return { ok: true, id: created.user.id };
  } catch {
    return { ok: false, error: "Staff provisioning is not available right now." };
  }
}


// ---------------- Dish Options / Add-ons (admin only) ----------------

export async function saveMenuItemOptionAction(
  menuItemId: string,
  input: MenuItemOptionInput,
  optionId?: string
): Promise<ActionResult> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, error: "Only administrators can manage dish options." };
  if (!/^[0-9a-fA-F-]{36}$/.test(menuItemId)) return { ok: false, error: "Choose a valid dish." };
  const parsed = menuItemOptionInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message || "Invalid option details." };
  const d = parsed.data;

  const { data: item } = await ctx.supabase
    .from("menu_items")
    .select("id")
    .eq("id", menuItemId)
    .maybeSingle();
  if (!item) return { ok: false, error: "This dish no longer exists." };

  const payload = {
    menu_item_id: menuItemId,
    option_group: d.optionGroup,
    option_name: d.optionName,
    price_delta_pkr: d.priceDeltaPkr,
    is_required: d.isRequired,
    is_active: d.isActive
  };

  if (optionId) {
    const { error } = await ctx.supabase
      .from("menu_item_options")
      .update(payload)
      .eq("id", optionId)
      .eq("menu_item_id", menuItemId);
    if (error) return { ok: false, error: extractDbError(error) };
    revalidatePublicMenu();
    return { ok: true, id: optionId };
  }

  const { data: inserted, error } = await ctx.supabase
    .from("menu_item_options")
    .insert(payload)
    .select("id")
    .single();
  if (error) return { ok: false, error: extractDbError(error) };
  revalidatePublicMenu();
  return { ok: true, id: String(inserted.id) };
}

export async function deleteMenuItemOptionAction(
  menuItemId: string,
  optionId: string
): Promise<ActionResult> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, error: "Only administrators can delete dish options." };
  const { error } = await ctx.supabase
    .from("menu_item_options")
    .delete()
    .eq("id", optionId)
    .eq("menu_item_id", menuItemId);
  if (error) return { ok: false, error: extractDbError(error) };
  revalidatePublicMenu();
  return { ok: true };
}

// ---------------- Staff Roles & Access (admin only, schema profiles only) ----------------

export async function updateStaffRoleAction(
  userId: string,
  role: "admin" | "staff"
): Promise<ActionResult> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, error: "Only administrators can change staff roles." };
  if (role !== "admin" && role !== "staff") return { ok: false, error: "Choose a valid staff role." };

  // Scope strictly to a row in OUR schema's profiles table — never touch POS or other Auth users.
  const { data: target } = await ctx.supabase
    .from("profiles")
    .select("id")
    .eq("id", userId)
    .maybeSingle();
  if (!target) return { ok: false, error: "This user is not listed in this restaurant's staff profiles." };

  const { error } = await ctx.supabase
    .from("profiles")
    .update({ role })
    .eq("id", userId);
  // DB trigger guard_profile_admin_count prevents demoting the last administrator.
  if (error) return { ok: false, error: extractDbError(error) };

  revalidatePath("/admin/staff");
  revalidatePath("/admin");
  return { ok: true, id: userId };
}

export async function removeStaffAccessAction(userId: string): Promise<ActionResult> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, error: "Only administrators can remove staff access." };
  if (userId === ctx.user.id) {
    return { ok: false, error: "You cannot remove your own access from your active session." };
  }

  // Removing a row from our schema's profiles revokes restaurant admin/staff permissions
  // immediately (RLS is_admin()/is_staff_or_admin() read profiles). It NEVER deletes or
  // modifies shared Supabase Auth users or POS accounts.
  const { error } = await ctx.supabase.from("profiles").delete().eq("id", userId);
  // DB trigger guard_profile_admin_count prevents deleting the last administrator.
  if (error) return { ok: false, error: extractDbError(error) };

  revalidatePath("/admin/staff");
  revalidatePath("/admin");
  return { ok: true, id: userId };
}
