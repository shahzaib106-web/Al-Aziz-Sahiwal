"use client";

import { useMemo, useRef, useState, useTransition, type ChangeEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import { Edit3, Plus, Search, Trash2, Upload, X } from "lucide-react";
import {
  menuItemInputSchema,
  menuItemOptionInputSchema,
  type MenuItemInput
} from "@/lib/validations/schemas";
import {
  deleteMenuItemAction,
  deleteMenuItemOptionAction,
  saveMenuItemAction,
  saveMenuItemOptionAction,
  toggleMenuItemAvailabilityAction
} from "@/features/admin/actions";
import { resolveImageUrl } from "@/lib/utils";
import { formatPkr, portionLabel } from "@/lib/pricing/pricing";
import { useModalA11y } from "@/components/ui/use-dialog-a11y";
import type {
  MenuCategoryRow,
  MenuItemOptionRow,
  MenuItemPriceRow,
  MenuItemRow
} from "@/types/database.types";

interface AdminMenuManagerProps {
  categories: MenuCategoryRow[];
  items: MenuItemRow[];
  prices: MenuItemPriceRow[];
  options: MenuItemOptionRow[];
}

const LOCAL_DISH_IMAGES = [
  "/images/dishes/desi-karahi.webp",
  "/images/dishes/desi-shorba.webp",
  "/images/dishes/mutton-karahi.webp",
  "/images/dishes/mutton-white.webp",
  "/images/dishes/mutton-rosh.webp",
  "/images/dishes/beef-karahi.webp",
  "/images/dishes/chicken-white.webp",
  "/images/dishes/chicken-makhni.webp",
  "/images/dishes/chicken-jalfrezi.webp",
  "/images/dishes/daal.webp",
  "/images/dishes/malai-boti.webp",
  "/images/dishes/boti-platter.webp",
  "/images/dishes/seekh-kabab.webp",
  "/images/dishes/tikka-boti.webp",
  "/images/dishes/tikka-skewers.webp",
  "/images/dishes/gola-kabab.webp",
  "/images/dishes/biryani-photo.webp",
  "/images/dishes/pulao.webp",
  "/images/dishes/fried-rice.webp",
  "/images/dishes/paratha.webp",
  "/images/dishes/naan-photo.webp",
  "/images/dishes/roti-meal.webp"
];

type FormFields = Omit<MenuItemInput, "prices">;

export function AdminMenuManager({ categories, items, prices, options }: AdminMenuManagerProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [editingItem, setEditingItem] = useState<MenuItemRow | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [priceMode, setPriceMode] = useState<"half_full" | "single">("half_full");
  const [draftPrices, setDraftPrices] = useState<MenuItemInput["prices"]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingOptionId, setEditingOptionId] = useState<string | null>(null);
  const [optGroup, setOptGroup] = useState("");
  const [optName, setOptName] = useState("");
  const [optDelta, setOptDelta] = useState("0");
  const [optRequired, setOptRequired] = useState(false);
  const [optActive, setOptActive] = useState(true);
  const [optMsg, setOptMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [optBusy, setOptBusy] = useState(false);
  const [confirmDeleteOptId, setConfirmDeleteOptId] = useState<string | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  useModalA11y(formOpen, () => setFormOpen(false), modalRef);

  const { register, handleSubmit, reset, setValue, watch } = useForm<FormFields>({
    defaultValues: {
      categoryId: categories[0]?.id || "",
      nameEn: "",
      nameUr: "",
      description: "",
      imagePath: LOCAL_DISH_IMAGES[0],
      isAvailable: true,
      isFeatured: false,
      sortOrder: 100,
      badge: ""
    }
  });

  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      if (catFilter !== "all" && it.category_id !== catFilter) return false;
      if (!q) return true;
      return it.name_en.toLowerCase().includes(q) || it.name_ur.includes(query.trim());
    });
  }, [items, catFilter, query]);

  const openCreateForm = () => {
    setEditingItem(null);
    setFormError(null);
    setPriceMode("half_full");
    setDraftPrices([
      { portion: "half", pricePkr: 1000, isAvailable: true },
      { portion: "full", pricePkr: 1900, isAvailable: true }
    ]);
    reset({
      categoryId: categories[0]?.id || "",
      nameEn: "",
      nameUr: "",
      description: "",
      imagePath: LOCAL_DISH_IMAGES[0],
      isAvailable: true,
      isFeatured: false,
      sortOrder: 100,
      badge: ""
    });
    resetOptionDraft();
    setOptMsg(null);
    setFormOpen(true);
  };

  const openEditForm = (item: MenuItemRow) => {
    setEditingItem(item);
    setFormError(null);
    const itemPrices = prices
      .filter((p) => p.menu_item_id === item.id)
      .map((p) => ({ portion: p.portion, pricePkr: p.price_pkr, isAvailable: p.is_available }));
    const isSingle = itemPrices.some((p) => p.portion === "single");
    setPriceMode(isSingle ? "single" : "half_full");
    if (isSingle) {
      setDraftPrices(itemPrices.filter((p) => p.portion === "single"));
    } else {
      const half = itemPrices.find((p) => p.portion === "half");
      const full = itemPrices.find((p) => p.portion === "full");
      setDraftPrices([
        half || { portion: "half", pricePkr: 1000, isAvailable: true },
        full || { portion: "full", pricePkr: 1900, isAvailable: true }
      ]);
    }
    reset({
      categoryId: item.category_id,
      nameEn: item.name_en,
      nameUr: item.name_ur,
      description: item.description || "",
      imagePath: item.image_path,
      isAvailable: item.is_available,
      isFeatured: item.is_featured,
      sortOrder: item.sort_order,
      badge: item.badge || ""
    });
    resetOptionDraft();
    setOptMsg(null);
    setFormOpen(true);
  };

  const switchPriceMode = (mode: "half_full" | "single") => {
    setPriceMode(mode);
    if (mode === "single") {
      const existingSingle = draftPrices.find((p) => p.portion === "single");
      const existingHalf = draftPrices.find((p) => p.portion === "half");
      setDraftPrices([
        existingSingle || {
          portion: "single",
          pricePkr: existingHalf ? existingHalf.pricePkr : 500,
          isAvailable: true
        }
      ]);
    } else {
      const half = draftPrices.find((p) => p.portion === "half");
      const full = draftPrices.find((p) => p.portion === "full");
      setDraftPrices([
        half || { portion: "half", pricePkr: 1000, isAvailable: true },
        full || { portion: "full", pricePkr: 1900, isAvailable: true }
      ]);
    }
  };

  const updatePriceField = (
    portion: "half" | "full" | "single",
    field: "pricePkr" | "isAvailable",
    value: number | boolean
  ) => {
    setDraftPrices((prev) =>
      prev.map((p) => (p.portion === portion ? { ...p, [field]: value } : p))
    );
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFormError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("bucket", "menu-images");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const body = await res.json();
      if (!res.ok) {
        setFormError(body.error || "Image upload failed.");
      } else {
        setValue("imagePath", body.imagePath || body.path);
        setNotice(`Image uploaded successfully to ${body.imagePath}`);
      }
    } catch {
      setFormError("Image upload failed due to a network error.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    const candidate: MenuItemInput = {
      ...values,
      badge: values.badge || null,
      prices: draftPrices
    };
    const parsed = menuItemInputSchema.safeParse(candidate);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || "Please check dish fields and prices.");
      return;
    }
    startTransition(async () => {
      const res = await saveMenuItemAction(parsed.data, editingItem?.id);
      if (res.ok) {
        setFormOpen(false);
        setNotice(editingItem ? "Dish and prices updated." : "New dish added to the menu.");
        router.refresh();
      } else {
        setFormError(res.error || "Could not save dish.");
      }
    });
  });

  const handleToggleAvailability = (item: MenuItemRow) => {
    startTransition(async () => {
      const res = await toggleMenuItemAvailabilityAction(item.id, !item.is_available);
      if (res.ok) {
        setNotice(`${item.name_en} is now ${!item.is_available ? "available" : "hidden"}.`);
        router.refresh();
      } else {
        setNotice(res.error || "Could not change availability.");
      }
    });
  };

  const handleDelete = (item: MenuItemRow) => {
    startTransition(async () => {
      const res = await deleteMenuItemAction(item.id);
      if (res.ok) {
        setConfirmDeleteId(null);
        setNotice(`Deleted ${item.name_en}.`);
        router.refresh();
      } else {
        setNotice(res.error || "Could not delete dish.");
      }
    });
  };

  function resetOptionDraft() {
    setEditingOptionId(null);
    setOptGroup("");
    setOptName("");
    setOptDelta("0");
    setOptRequired(false);
    setOptActive(true);
    setConfirmDeleteOptId(null);
  }

  const handleSaveOptionClick = async () => {
    if (!editingItem) return;
    const deltaVal = optDelta.trim();
    const candidate = {
      optionGroup: optGroup,
      optionName: optName,
      priceDeltaPkr: deltaVal === "" ? Number.NaN : Number(deltaVal),
      isRequired: optRequired,
      isActive: optActive
    };
    const parsed = menuItemOptionInputSchema.safeParse(candidate);
    if (!parsed.success) {
      setOptMsg({ ok: false, text: parsed.error.issues[0]?.message || "Please check option fields." });
      return;
    }
    setOptBusy(true);
    setOptMsg(null);
    try {
      const res = await saveMenuItemOptionAction(editingItem.id, parsed.data, editingOptionId || undefined);
      if (res.ok) {
        const msg = editingOptionId ? "Option updated." : "Option added.";
        resetOptionDraft();
        setOptMsg({ ok: true, text: msg });
        router.refresh();
      } else {
        setOptMsg({ ok: false, text: res.error || "Could not save option." });
      }
    } catch {
      setOptMsg({ ok: false, text: "Could not save option due to a network error." });
    } finally {
      setOptBusy(false);
    }
  };

  const handleDeleteOptionClick = async (optId: string) => {
    if (!editingItem) return;
    setOptBusy(true);
    try {
      const res = await deleteMenuItemOptionAction(editingItem.id, optId);
      if (res.ok) {
        if (editingOptionId === optId) resetOptionDraft();
        setConfirmDeleteOptId(null);
        setOptMsg({ ok: true, text: "Option deleted." });
        router.refresh();
      } else {
        setOptMsg({ ok: false, text: res.error || "Could not delete option." });
      }
    } catch {
      setOptMsg({ ok: false, text: "Could not delete option due to a network error." });
    } finally {
      setOptBusy(false);
    }
  };

  const currentImagePath = watch("imagePath");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-brand-ink">Menu &amp; Prices</h1>
          <p className="mt-1 text-sm text-brand-muted">
            Manage dishes, availability, featured flags and real Half / Full / Single portion prices ({items.length} dishes).
          </p>
        </div>
        <Button
          variant="contained"
          data-testid="add-menu-item-button"
          onClick={openCreateForm}
          startIcon={<Plus className="h-4 w-4" />}
          sx={{
            backgroundColor: "#d9141d",
            borderRadius: "9999px",
            minHeight: 46,
            px: 3,
            fontWeight: 700,
            textTransform: "none",
            "&:hover": { backgroundColor: "#b30f17" }
          }}
        >
          Add Dish
        </Button>
      </div>

      {notice ? (
        <div
          role="status"
          data-testid="menu-admin-notice"
          className="flex items-center justify-between rounded-xl bg-white px-4 py-3 text-sm font-semibold text-brand-ink shadow-sm"
        >
          <span>{notice}</span>
          <button type="button" aria-label="Dismiss notice" onClick={() => setNotice(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      <div className="flex flex-col gap-4 rounded-2xl border border-brand-line bg-white p-4 sm:flex-row sm:items-center">
        <TextField
          size="small"
          label="Search dishes"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          fullWidth
          InputProps={{ startAdornment: <Search className="mr-2 h-4 w-4 text-gray-500" /> }}
          inputProps={{ "data-testid": "admin-menu-search" }}
        />
        <TextField
          select
          size="small"
          label="Category"
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          sx={{ minWidth: { xs: "100%", sm: 260 } }}
        >
          <MenuItem value="all">All categories</MenuItem>
          {categories.map((c) => (
            <MenuItem key={c.id} value={c.id}>
              {c.name_en}
            </MenuItem>
          ))}
        </TextField>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-brand-line bg-white shadow-sm">
        <table className="w-full min-w-[920px] text-left text-sm">
          <thead>
            <tr className="border-b border-brand-line text-xs uppercase tracking-wider text-brand-muted">
              <th className="py-3 pl-4">Dish</th>
              <th className="py-3">Category</th>
              <th className="py-3">Portions &amp; Prices</th>
              <th className="py-3">Featured</th>
              <th className="py-3">Availability</th>
              <th className="py-3 pr-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-line" data-testid="admin-menu-table">
            {filtered.map((item) => {
              const itemPrices = prices.filter((p) => p.menu_item_id === item.id);
              return (
                <tr key={item.id} data-testid={`admin-dish-row-${item.id}`} className="align-middle">
                  <td className="py-3 pl-4">
                    <div className="flex items-center gap-3">
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-brand-cream">
                        <Image
                          src={resolveImageUrl(item.image_path)}
                          alt={item.name_en}
                          fill
                          sizes="48px"
                          className="object-cover"
                          unoptimized={item.image_path.includes("supabase")}
                        />
                      </div>
                      <div>
                        <p className="font-semibold text-brand-ink">{item.name_en}</p>
                        <p dir="rtl" lang="ur" className="text-left font-urdu text-xs text-brand-red">
                          {item.name_ur}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 text-xs font-semibold">
                    {categoryById.get(item.category_id)?.name_en || item.category_id}
                  </td>
                  <td className="py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {itemPrices.length === 0 ? (
                        <span className="text-xs text-brand-red">No price configured</span>
                      ) : (
                        itemPrices
                          .slice()
                          .sort((a, b) => (a.portion === "single" ? 1 : a.portion === "half" ? -1 : 1) - (b.portion === "single" ? 1 : b.portion === "half" ? -1 : 1))
                          .map((p) => (
                            <span
                              key={p.id}
                              className={`rounded-md px-2 py-1 text-xs font-semibold ${
                                p.is_available ? "bg-brand-cream text-brand-ink" : "bg-gray-200 text-gray-500 line-through"
                              }`}
                            >
                              {portionLabel(p.portion)} {formatPkr(p.price_pkr)}
                            </span>
                          ))
                      )}
                    </div>
                  </td>
                  <td className="py-3">{item.is_featured ? "Yes" : "—"}</td>
                  <td className="py-3">
                    <button
                      type="button"
                      data-testid={`toggle-dish-availability-${item.id}`}
                      onClick={() => handleToggleAvailability(item)}
                      disabled={isPending}
                      className={`min-h-[36px] rounded-full px-3 text-xs font-bold ${
                        item.is_available
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-200 text-gray-700"
                      }`}
                    >
                      {item.is_available ? "Available" : "Unavailable"}
                    </button>
                  </td>
                  <td className="py-3 pr-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        data-testid={`edit-dish-${item.id}`}
                        onClick={() => openEditForm(item)}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-brand-cream px-3 text-xs font-bold text-brand-ink hover:bg-brand-sand"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Edit
                      </button>
                      {confirmDeleteId === item.id ? (
                        <button
                          type="button"
                          data-testid={`confirm-delete-dish-${item.id}`}
                          onClick={() => handleDelete(item)}
                          disabled={isPending}
                          className="inline-flex min-h-[38px] items-center rounded-lg bg-brand-red px-3 text-xs font-bold text-white"
                        >
                          Confirm Delete
                        </button>
                      ) : (
                        <button
                          type="button"
                          data-testid={`delete-dish-${item.id}`}
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="inline-flex min-h-[38px] items-center rounded-lg border border-brand-line px-2.5 text-brand-muted hover:text-brand-red"
                          aria-label={`Delete ${item.name_en}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {formOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6">
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="menu-form-heading"
            tabIndex={-1}
            data-testid="menu-item-form-modal"
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl outline-none sm:p-8"
          >
            <div className="flex items-center justify-between">
              <h2 id="menu-form-heading" className="font-serif text-2xl font-semibold text-brand-ink">
                {editingItem ? `Edit ${editingItem.name_en}` : "Add New Dish"}
              </h2>
              <button
                type="button"
                aria-label="Close dish form"
                onClick={() => setFormOpen(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand-cream"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError ? (
              <div role="alert" data-testid="menu-form-error" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-brand-red">
                {formError}
              </div>
            ) : null}

            <form onSubmit={onSubmit} className="mt-6 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Dish Name (English)" required {...register("nameEn")} inputProps={{ "data-testid": "dish-name-en-input" }} />
                <TextField label="Dish Name (Urdu)" required inputProps={{ dir: "rtl", "data-testid": "dish-name-ur-input" }} {...register("nameUr")} />
              </div>

              <TextField
                label="Description"
                multiline
                rows={3}
                fullWidth
                {...register("description")}
                inputProps={{ "data-testid": "dish-description-input" }}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  select
                  label="Category"
                  {...register("categoryId")}
                  value={watch("categoryId")}
                  SelectProps={{ native: true }}
                  inputProps={{ "data-testid": "dish-category-input" }}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name_en}
                    </option>
                  ))}
                </TextField>
                <TextField
                  type="number"
                  label="Sort Order"
                  {...register("sortOrder", { valueAsNumber: true })}
                  inputProps={{ "data-testid": "dish-sort-order-input" }}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Badge (optional, e.g. Bestseller)" {...register("badge")} inputProps={{ "data-testid": "dish-badge-input" }} />
                <div className="flex flex-wrap items-center gap-5 pt-3 text-sm font-semibold">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" {...register("isAvailable")} data-testid="dish-is-available-input" className="h-4 w-4" />
                    Available on website
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" {...register("isFeatured")} data-testid="dish-is-featured-input" className="h-4 w-4" />
                    Featured
                  </label>
                </div>
              </div>

              {/* Images */}
              <fieldset className="rounded-2xl border border-brand-line p-4">
                <legend className="px-2 text-sm font-bold text-brand-ink">Dish Image</legend>
                <input type="hidden" {...register("imagePath")} />
                <div className="flex flex-wrap items-center gap-4">
                  <div className="relative h-24 w-32 overflow-hidden rounded-xl bg-brand-cream">
                    <Image
                      src={resolveImageUrl(currentImagePath)}
                      alt="Dish preview"
                      fill
                      sizes="128px"
                      className="object-cover"
                      unoptimized={Boolean(currentImagePath && !currentImagePath.startsWith("/"))}
                    />
                  </div>
                  <div className="flex-1 space-y-3">
                    <TextField
                      size="small"
                      label="Image path or URL"
                      fullWidth
                      value={currentImagePath || ""}
                      onChange={(e) => setValue("imagePath", e.target.value)}
                      inputProps={{ "data-testid": "dish-image-path-input" }}
                    />
                    <div className="flex flex-wrap gap-2">
                      <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-brand-cream px-4 text-xs font-bold text-brand-ink hover:bg-brand-sand">
                        <Upload className="h-4 w-4" />
                        {uploading ? "Uploading..." : "Upload JPG / PNG / WebP (≤5MB)"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleFileUpload}
                          className="sr-only"
                          data-testid="dish-image-file-input"
                        />
                      </label>
                      <select
                        aria-label="Choose from library photos"
                        className="min-h-[42px] rounded-xl border border-brand-line px-3 text-xs"
                        value={currentImagePath && currentImagePath.startsWith("/images/dishes/") ? currentImagePath : ""}
                        onChange={(e) => {
                          if (e.target.value) setValue("imagePath", e.target.value);
                        }}
                      >
                        <option value="">Library photo…</option>
                        {LOCAL_DISH_IMAGES.map((p) => (
                          <option key={p} value={p}>
                            {p.split("/").pop()?.replace(".webp", "")}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </fieldset>

              {/* Portion prices */}
              <fieldset className="rounded-2xl border border-brand-line p-4">
                <legend className="px-2 text-sm font-bold text-brand-ink">Portion Type &amp; Real Prices (PKR)</legend>
                <div className="flex gap-3">
                  <label className={`flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border px-4 text-xs font-bold ${priceMode === "half_full" ? "border-brand-red bg-brand-cream text-brand-red" : "border-gray-300"}`}>
                    <input
                      type="radio"
                      name="priceMode"
                      checked={priceMode === "half_full"}
                      onChange={() => switchPriceMode("half_full")}
                    />
                    Half &amp; Full Portions
                  </label>
                  <label className={`flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border px-4 text-xs font-bold ${priceMode === "single" ? "border-brand-red bg-brand-cream text-brand-red" : "border-gray-300"}`}>
                    <input
                      type="radio"
                      name="priceMode"
                      checked={priceMode === "single"}
                      onChange={() => switchPriceMode("single")}
                    />
                    Single Portion Only
                  </label>
                </div>

                <div className="mt-4 space-y-3">
                  {draftPrices.map((p) => (
                    <div key={p.portion} className="flex flex-wrap items-center gap-4 rounded-xl bg-brand-cream p-3">
                      <span className="w-24 text-sm font-bold text-brand-ink">{portionLabel(p.portion)}</span>
                      <label className="flex items-center gap-2 text-xs font-semibold">
                        Price (PKR)
                        <input
                          type="number"
                          min={1}
                          step={1}
                          value={p.pricePkr}
                          data-testid={`price-${p.portion}-input`}
                          onChange={(e) =>
                            updatePriceField(p.portion, "pricePkr", Number.parseInt(e.target.value || "0", 10))
                          }
                          className="h-10 w-28 rounded-lg border border-brand-line bg-white px-3 text-sm font-bold"
                        />
                      </label>
                      <label className="flex items-center gap-2 text-xs font-semibold">
                        <input
                          type="checkbox"
                          checked={p.isAvailable}
                          data-testid={`price-${p.portion}-enabled`}
                          onChange={(e) => updatePriceField(p.portion, "isAvailable", e.target.checked)}
                          className="h-4 w-4"
                        />
                        Enabled
                      </label>
                    </div>
                  ))}
                </div>
              </fieldset>

              {/* Optional add-on / option CRUD for saved dishes */}
              <fieldset data-testid="dish-options-section" className="rounded-2xl border border-brand-line p-4">
                <legend className="px-2 text-sm font-bold text-brand-ink">Dish Options &amp; Add-ons (Optional)</legend>
                {!editingItem ? (
                  <p className="text-xs text-brand-muted">
                    Save this dish first, then open Edit to attach real add-ons or option groups. Options are never invented automatically; only options you add here appear on the website.
                  </p>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs text-brand-muted">
                      Optional add-ons let customers pick extras with real PKR adjustments. Required groups must be chosen before adding to cart. Reference dishes only show options you create here.
                    </p>
                    {options.filter((o) => o.menu_item_id === editingItem.id).length === 0 ? (
                      <p className="rounded-lg bg-brand-cream px-3 py-2 text-xs text-brand-muted">No options added yet for this dish.</p>
                    ) : (
                      <div className="space-y-2">
                        {options
                          .filter((o) => o.menu_item_id === editingItem.id)
                          .map((opt) => (
                            <div
                              key={opt.id}
                              data-testid={`option-row-${opt.id}`}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-brand-cream px-3 py-2 text-xs"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-brand-ink">
                                  {opt.option_group}: {opt.option_name}
                                </span>
                                <span className="font-semibold text-brand-red">+{formatPkr(opt.price_delta_pkr)}</span>
                                {opt.is_required ? (
                                  <span className="rounded-full bg-brand-red/10 px-2 py-0.5 font-semibold text-brand-red">Required</span>
                                ) : null}
                                {!opt.is_active ? (
                                  <span className="rounded-full bg-neutral-200 px-2 py-0.5 font-semibold text-neutral-700">Hidden</span>
                                ) : null}
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  data-testid={`edit-option-${opt.id}`}
                                  className="min-h-[44px] rounded-lg border border-brand-line bg-white px-3 font-semibold text-brand-ink"
                                  onClick={() => {
                                    setEditingOptionId(opt.id);
                                    setOptGroup(opt.option_group);
                                    setOptName(opt.option_name);
                                    setOptDelta(String(opt.price_delta_pkr));
                                    setOptRequired(opt.is_required);
                                    setOptActive(opt.is_active);
                                    setConfirmDeleteOptId(null);
                                  }}
                                >
                                  Edit
                                </button>
                                {confirmDeleteOptId === opt.id ? (
                                  <button
                                    type="button"
                                    data-testid={`confirm-delete-option-${opt.id}`}
                                    disabled={optBusy}
                                    className="min-h-[44px] rounded-lg bg-brand-red px-3 font-bold text-white disabled:opacity-50"
                                    onClick={() => handleDeleteOptionClick(opt.id)}
                                  >
                                    Confirm Delete
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    data-testid={`delete-option-${opt.id}`}
                                    aria-label={`Delete option ${opt.option_name}`}
                                    className="min-h-[44px] rounded-lg border border-brand-red/30 bg-white px-3 font-semibold text-brand-red"
                                    onClick={() => {
                                      setConfirmDeleteOptId(opt.id);
                                      setOptMsg(null);
                                    }}
                                  >
                                    Delete
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                      </div>
                    )}

                    <div className="rounded-xl border border-brand-line bg-brand-cream/60 p-3">
                      <p className="mb-2 text-xs font-bold text-brand-ink">
                        {editingOptionId ? "Edit selected option" : "Add a new option to this dish"}
                      </p>
                      <div className="grid gap-3 sm:grid-cols-3">
                        <label className="block text-xs font-semibold text-brand-ink">
                          Option group
                          <input
                            type="text"
                            data-testid="option-group-input"
                            value={optGroup}
                            onChange={(e) => setOptGroup(e.target.value)}
                            placeholder="e.g. Extra Add-ons"
                            className="mt-1 min-h-[44px] w-full rounded-lg border border-brand-line bg-white px-3 text-sm font-medium text-brand-ink"
                          />
                        </label>
                        <label className="block text-xs font-semibold text-brand-ink">
                          Option name
                          <input
                            type="text"
                            data-testid="option-name-input"
                            value={optName}
                            onChange={(e) => setOptName(e.target.value)}
                            placeholder="e.g. Extra Desi Ghee"
                            className="mt-1 min-h-[44px] w-full rounded-lg border border-brand-line bg-white px-3 text-sm font-medium text-brand-ink"
                          />
                        </label>
                        <label className="block text-xs font-semibold text-brand-ink">
                          Extra price (PKR)
                          <input
                            type="number"
                            min="0"
                            step="1"
                            data-testid="option-price-delta-input"
                            value={optDelta}
                            onChange={(e) => setOptDelta(e.target.value)}
                            className="mt-1 min-h-[44px] w-full rounded-lg border border-brand-line bg-white px-3 text-sm font-bold text-brand-ink"
                          />
                        </label>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-5 text-xs font-semibold text-brand-ink">
                          <label className="flex min-h-[44px] items-center gap-2">
                            <input
                              type="checkbox"
                              data-testid="option-required-input"
                              checked={optRequired}
                              onChange={(e) => setOptRequired(e.target.checked)}
                              className="h-4 w-4"
                            />
                            Required group choice
                          </label>
                          <label className="flex min-h-[44px] items-center gap-2">
                            <input
                              type="checkbox"
                              data-testid="option-active-input"
                              checked={optActive}
                              onChange={(e) => setOptActive(e.target.checked)}
                              className="h-4 w-4"
                            />
                            Active on website
                          </label>
                        </div>
                        <div className="flex items-center gap-2">
                          {editingOptionId ? (
                            <button
                              type="button"
                              onClick={() => resetOptionDraft()}
                              className="min-h-[44px] rounded-xl px-3 text-xs font-semibold text-brand-muted underline"
                            >
                              Cancel option edit
                            </button>
                          ) : null}
                          <button
                            type="button"
                            data-testid="save-option-button"
                            disabled={optBusy}
                            onClick={handleSaveOptionClick}
                            className="min-h-[44px] rounded-xl bg-brand-red px-4 text-xs font-bold text-white disabled:opacity-50"
                          >
                            {optBusy ? "Saving option..." : editingOptionId ? "Update Option" : "Add Option"}
                          </button>
                        </div>
                      </div>
                    </div>
                    <p
                      role="status"
                      aria-live="polite"
                      data-testid="option-feedback"
                      className={`text-xs font-semibold ${optMsg ? (optMsg.ok ? "text-green-700" : "text-brand-red") : "sr-only"}`}
                    >
                      {optMsg ? optMsg.text : ""}
                    </p>
                  </div>
                )}
              </fieldset>

              <div className="flex justify-end gap-3">
                <Button type="button" variant="outlined" onClick={() => setFormOpen(false)} sx={{ borderRadius: "9999px", textTransform: "none" }}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="contained"
                  disabled={isPending || uploading}
                  data-testid="save-menu-item-button"
                  sx={{
                    backgroundColor: "#d9141d",
                    borderRadius: "9999px",
                    px: 4,
                    fontWeight: 700,
                    textTransform: "none",
                    "&:hover": { backgroundColor: "#b30f17" }
                  }}
                >
                  {isPending ? "Saving..." : "Save Dish & Prices"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
