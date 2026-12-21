"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import { Plus, Trash2, X } from "lucide-react";
import { categoryInputSchema, type CategoryInput } from "@/lib/validations/schemas";
import {
  deleteCategoryAction,
  saveCategoryAction,
  toggleCategoryActiveAction
} from "@/features/admin/actions";
import { slugify } from "@/lib/utils";
import type { MenuCategoryRow } from "@/types/database.types";

export function AdminCategoriesManager({
  categories,
  itemCounts
}: {
  categories: MenuCategoryRow[];
  itemCounts: Record<string, number>;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<MenuCategoryRow | null>(null);
  const [formVisible, setFormVisible] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<CategoryInput>({
    resolver: zodResolver(categoryInputSchema),
    defaultValues: {
      nameEn: "",
      nameUr: "",
      slug: "",
      description: "",
      sortOrder: 100,
      isActive: true
    }
  });

  const openNew = () => {
    setEditing(null);
    reset({ nameEn: "", nameUr: "", slug: "", description: "", sortOrder: (categories.length + 1) * 10, isActive: true });
    setFormVisible(true);
  };

  const openEdit = (cat: MenuCategoryRow) => {
    setEditing(cat);
    reset({
      nameEn: cat.name_en,
      nameUr: cat.name_ur,
      slug: cat.slug,
      description: cat.description || "",
      sortOrder: cat.sort_order,
      isActive: cat.is_active
    });
    setFormVisible(true);
  };

  const onSubmit = handleSubmit((values) => {
    startTransition(async () => {
      const res = await saveCategoryAction(values, editing?.id);
      if (res.ok) {
        setStatusMsg({ ok: true, text: editing ? "Category updated." : "Category added." });
        setFormVisible(false);
        router.refresh();
      } else {
        setStatusMsg({ ok: false, text: res.error || "Could not save category." });
      }
    });
  });

  const onToggle = (cat: MenuCategoryRow) => {
    startTransition(async () => {
      const res = await toggleCategoryActiveAction(cat.id, !cat.is_active);
      if (res.ok) router.refresh();
      else setStatusMsg({ ok: false, text: res.error || "Could not update category." });
    });
  };

  const onDelete = (cat: MenuCategoryRow) => {
    startTransition(async () => {
      const res = await deleteCategoryAction(cat.id);
      if (res.ok) {
        setStatusMsg({ ok: true, text: "Category deleted." });
        setConfirmDelete(null);
        router.refresh();
      } else {
        setStatusMsg({ ok: false, text: res.error || "Could not delete category." });
        setConfirmDelete(null);
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-brand-ink">Categories</h1>
          <p className="mt-1 text-sm text-brand-muted">Manage menu categories and their display order.</p>
        </div>
        <Button
          variant="contained"
          data-testid="add-category-button"
          onClick={openNew}
          startIcon={<Plus className="h-4 w-4" />}
          sx={{ backgroundColor: "#d9141d", borderRadius: "9999px", textTransform: "none", "&:hover": { backgroundColor: "#b30f17" } }}
        >
          Add Category
        </Button>
      </div>

      {statusMsg ? (
        <div
          role={statusMsg.ok ? "status" : "alert"}
          data-testid="category-feedback"
          className={`rounded-xl px-4 py-3 text-sm font-semibold ${statusMsg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-brand-red"}`}
        >
          {statusMsg.text}
        </div>
      ) : null}

      {formVisible ? (
        <form
          onSubmit={onSubmit}
          data-testid="category-form"
          className="rounded-2xl border border-brand-line bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold">{editing ? "Edit Category" : "New Category"}</h2>
            <button type="button" aria-label="Close category form" onClick={() => setFormVisible(false)}>
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <TextField
              label="Name (English)"
              {...register("nameEn", {
                onChange: (e) => {
                  if (!editing) setValue("slug", slugify(e.target.value));
                }
              })}
              error={Boolean(errors.nameEn)}
              helperText={errors.nameEn?.message}
              inputProps={{ "data-testid": "category-name-en-input" }}
            />
            <TextField
              label="Name (Urdu)"
              {...register("nameUr")}
              inputProps={{ dir: "rtl", "data-testid": "category-name-ur-input" }}
            />
            <TextField
              label="Slug"
              {...register("slug")}
              error={Boolean(errors.slug)}
              helperText={errors.slug?.message}
              inputProps={{ "data-testid": "category-slug-input" }}
            />
          </div>
          <div className="mt-4 grid items-start gap-4 md:grid-cols-[1fr_180px]">
            <TextField label="Description" {...register("description")} />
            <TextField
              type="number"
              label="Sort order"
              {...register("sortOrder", { valueAsNumber: true })}
            />
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={watch("isActive")} {...register("isActive")} className="h-4 w-4" />
            Active (visible on website)
          </label>
          <div className="mt-5">
            <Button
              type="submit"
              variant="contained"
              disabled={isPending}
              data-testid="save-category-button"
              sx={{ backgroundColor: "#d9141d", borderRadius: "9999px", px: 4, textTransform: "none", "&:hover": { backgroundColor: "#b30f17" } }}
            >
              Save Category
            </Button>
          </div>
        </form>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border border-brand-line bg-white shadow-sm">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-brand-line text-xs uppercase tracking-wider text-brand-muted">
              <th className="py-3 pl-4">Name</th>
              <th className="py-3">Slug</th>
              <th className="py-3">Order</th>
              <th className="py-3">Dishes</th>
              <th className="py-3">Active</th>
              <th className="py-3 pr-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-line">
            {categories.map((cat) => (
              <tr key={cat.id} data-testid={`category-row-${cat.slug}`}>
                <td className="py-3 pl-4">
                  <p className="font-semibold">{cat.name_en}</p>
                  <p dir="rtl" lang="ur" className="font-urdu text-xs text-brand-red">{cat.name_ur}</p>
                </td>
                <td className="py-3 font-mono text-xs">{cat.slug}</td>
                <td className="py-3">{cat.sort_order}</td>
                <td className="py-3">{itemCounts[cat.id] || 0}</td>
                <td className="py-3">
                  <button
                    type="button"
                    onClick={() => onToggle(cat)}
                    className={`rounded-full px-3 py-1 text-xs font-bold ${cat.is_active ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-700"}`}
                  >
                    {cat.is_active ? "Active" : "Hidden"}
                  </button>
                </td>
                <td className="py-3 pr-4">
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(cat)}
                      className="rounded-lg bg-brand-cream px-3 py-1.5 text-xs font-bold hover:bg-brand-sand"
                    >
                      Edit
                    </button>
                    {confirmDelete === cat.id ? (
                      <button
                        type="button"
                        onClick={() => onDelete(cat)}
                        className="rounded-lg bg-brand-red px-3 py-1.5 text-xs font-bold text-white"
                      >
                        Confirm Delete
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(cat.id)}
                        aria-label={`Delete ${cat.name_en}`}
                        className="rounded-lg border border-brand-line px-2.5 text-brand-muted hover:text-brand-red"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
