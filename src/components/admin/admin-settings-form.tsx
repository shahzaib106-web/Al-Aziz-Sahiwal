"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import { settingsInputSchema, type SettingsInput } from "@/lib/validations/schemas";
import { updateSettingsAction } from "@/features/admin/actions";
import type { RestaurantSettingsRow } from "@/types/database.types";

export function AdminSettingsForm({ settings }: { settings: RestaurantSettingsRow | null }) {
  const router = useRouter();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<SettingsInput>({
    resolver: zodResolver(settingsInputSchema) as Resolver<SettingsInput>,
    defaultValues: {
      phonePrimary: settings?.phone_primary || "+923196526413",
      phoneSecondary: settings?.phone_secondary || "",
      whatsappNumber: settings?.whatsapp_number || "923196526413",
      address: settings?.address || "",
      openingHours: settings?.opening_hours || "",
      deliveryEnabled: settings?.delivery_enabled ?? true,
      deliveryFeePkr: settings?.delivery_fee_pkr ?? null,
      minimumOrderPkr: settings?.minimum_order_pkr ?? 0
    }
  });

  const feeIsNull = watch("deliveryFeePkr") === null;
  const deliveryEnabled = watch("deliveryEnabled");

  const onSubmit = handleSubmit((values) => {
    startTransition(async () => {
      const payload: SettingsInput = {
        ...values,
        deliveryFeePkr: values.deliveryFeePkr === null ? null : Math.round(Number(values.deliveryFeePkr))
      };
      const res = await updateSettingsAction(payload);
      if (res.ok) {
        setMessage({ ok: true, text: "Restaurant settings saved successfully." });
        router.refresh();
      } else {
        setMessage({ ok: false, text: res.error || "Could not save settings." });
      }
    });
  });

  return (
    <form onSubmit={onSubmit} data-testid="admin-settings-form" className="max-w-3xl space-y-6 rounded-2xl border border-brand-line bg-white p-6 shadow-sm sm:p-8">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-brand-ink">Restaurant Settings</h1>
        <p className="mt-1 text-sm text-brand-muted">Changes save to PostgreSQL and apply immediately on the public website and checkout.</p>
      </div>

      {message ? (
        <div
          role={message.ok ? "status" : "alert"}
          data-testid="settings-feedback"
          className={`rounded-xl px-4 py-3 text-sm font-semibold ${message.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-brand-red"}`}
        >
          {message.text}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Primary Phone"
          {...register("phonePrimary")}
          error={Boolean(errors.phonePrimary)}
          helperText={errors.phonePrimary?.message}
          inputProps={{ "data-testid": "settings-phone-primary" }}
        />
        <TextField
          label="Secondary Phone (optional)"
          {...register("phoneSecondary")}
          inputProps={{ "data-testid": "settings-phone-secondary" }}
        />
      </div>

      <TextField
        label="WhatsApp Number (international digits, e.g. 923196526413)"
        fullWidth
        {...register("whatsappNumber")}
        error={Boolean(errors.whatsappNumber)}
        helperText={errors.whatsappNumber?.message}
        inputProps={{ "data-testid": "settings-whatsapp-number" }}
      />

      <TextField
        label="Restaurant Address"
        fullWidth
        multiline
        rows={2}
        {...register("address")}
        inputProps={{ "data-testid": "settings-address" }}
      />

      <TextField
        label="Opening Hours"
        fullWidth
        {...register("openingHours")}
        inputProps={{ "data-testid": "settings-opening-hours" }}
      />

      <fieldset className="space-y-4 rounded-2xl bg-brand-cream p-5">
        <legend className="px-2 text-sm font-bold text-brand-ink">Delivery Settings</legend>
        <label className="flex items-center gap-3 text-sm font-semibold">
          <input
            type="checkbox"
            {...register("deliveryEnabled")}
            data-testid="settings-delivery-enabled"
            className="h-5 w-5 accent-red-600"
          />
          Enable Home Delivery
        </label>

        <div className="border-t border-brand-line pt-3">
          <label className="flex items-center gap-3 text-sm font-semibold">
            <input
              type="checkbox"
              checked={feeIsNull}
              onChange={(e) => setValue("deliveryFeePkr", e.target.checked ? null : 0)}
              data-testid="settings-delivery-fee-unconfirmed"
              className="h-4 w-4 accent-red-600"
            />
            Confirm delivery charges on WhatsApp (do not set a fixed fee — NULL)
          </label>
          {!feeIsNull && deliveryEnabled ? (
            <div className="mt-3">
              <TextField
                type="number"
                label="Fixed Delivery Fee (PKR)"
                {...register("deliveryFeePkr", {
                  setValueAs: (v) => (v === "" || v === null || Number.isNaN(Number(v)) ? 0 : Number.parseInt(String(v), 10))
                })}
                inputProps={{ min: 0, step: 1, "data-testid": "settings-delivery-fee-input" }}
              />
            </div>
          ) : null}
        </div>

        <div className="border-t border-brand-line pt-3">
          <TextField
            type="number"
            label="Minimum Order for Delivery (PKR — 0 for no minimum)"
            {...register("minimumOrderPkr", {
              setValueAs: (v) => (v === "" || v === null || Number.isNaN(Number(v)) ? 0 : Number.parseInt(String(v), 10))
            })}
            error={Boolean(errors.minimumOrderPkr)}
            helperText={errors.minimumOrderPkr?.message}
            inputProps={{ min: 0, step: 1, "data-testid": "settings-min-order-input" }}
          />
        </div>
      </fieldset>

      <Button
        type="submit"
        variant="contained"
        disabled={isPending}
        data-testid="save-settings-button"
        sx={{ backgroundColor: "#d9141d", borderRadius: "9999px", px: 5, minHeight: 48, fontWeight: 700, textTransform: "none", "&:hover": { backgroundColor: "#b30f17" } }}
      >
        {isPending ? "Saving..." : "Save Settings"}
      </Button>
    </form>
  );
}
