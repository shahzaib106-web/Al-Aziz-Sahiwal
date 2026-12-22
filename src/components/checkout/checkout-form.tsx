"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CheckCircle2, MessageCircle, ShoppingBag } from "lucide-react";
import { makeCheckoutFormSchema, type CheckoutFormValues } from "@/lib/validations/schemas";
import { computeOrderTotals, formatPkr, portionLabel } from "@/lib/pricing/pricing";
import { useCartStore } from "@/features/cart/store";
import { useHydrated } from "@/hooks/use-hydrated";
import { cn } from "@/lib/utils";
import type { RestaurantSettings } from "@/types/menu";
import type { SavedOrderResponse } from "@/types/order";

interface CheckoutFormProps {
  settings: RestaurantSettings;
}

export function CheckoutForm({ settings }: CheckoutFormProps) {
  const items = useCartStore((s) => s.items);
  const clearCart = useCartStore((s) => s.clearCart);
  const hydrated = useHydrated();

  const schema = useMemo(
    () => makeCheckoutFormSchema(settings.deliveryEnabled),
    [settings.deliveryEnabled]
  );

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting }
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(schema),
    mode: "onSubmit",
    defaultValues: {
      customerName: "",
      customerPhone: "",
      orderType: settings.deliveryEnabled ? "delivery" : "takeaway",
      deliveryAddress: "",
      deliveryArea: "",
      deliveryInstructions: "",
      customerNotes: ""
    }
  });

  const orderType = watch("orderType");
  const [serverError, setServerError] = useState<string | null>(null);
  const [savedOrder, setSavedOrder] = useState<SavedOrderResponse | null>(null);

  const subtotalPkr = hydrated ? items.reduce((sum, i) => sum + i.unitPricePkr * i.quantity, 0) : 0;
  const totals = computeOrderTotals({
    subtotalPkr,
    orderType: orderType || "delivery",
    deliveryFeePkr: settings.deliveryFeePkr
  });

  useEffect(() => {
    if (orderType !== "delivery") {
      setValue("deliveryAddress", "");
      setValue("deliveryArea", "");
      setValue("deliveryInstructions", "");
    }
  }, [orderType, setValue]);

  const onSubmit = async (values: CheckoutFormValues) => {
    setServerError(null);
    if (items.length === 0) {
      setServerError("Your cart is empty. Please add dishes from the menu first.");
      return;
    }

    const payload = {
      customerName: values.customerName,
      customerPhone: values.customerPhone,
      orderType: values.orderType,
      deliveryAddress: values.orderType === "delivery" ? values.deliveryAddress : "",
      deliveryArea: values.orderType === "delivery" ? values.deliveryArea : "",
      deliveryInstructions: values.orderType === "delivery" ? values.deliveryInstructions : "",
      customerNotes: values.customerNotes,
      items: items.map((i) => ({
        menuItemId: i.menuItemId,
        portion: i.portion,
        quantity: i.quantity,
        instructions: i.instructions || "",
        optionIds: i.options.map((o) => o.id)
      }))
    };

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      let body: Partial<SavedOrderResponse> & { error?: string };
      try {
        body = await response.json();
      } catch {
        body = { error: "Unexpected server response. Please try again." };
      }

      if (!response.ok || !body.order || !body.whatsappUrl) {
        setServerError(body.error || "Could not save your order. Please try again or call us directly.");
        return;
      }

      // Order is safely persisted in PostgreSQL BEFORE we ever offer wa.me.
      setSavedOrder(body as SavedOrderResponse);
      clearCart();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setServerError("Network error while saving your order. Your cart is unchanged — please try again.");
    }
  };

  if (savedOrder) {
    const { order } = savedOrder;
    return (
      <section
        data-testid="order-confirmation"
        aria-labelledby="order-confirmation-heading"
        className="mx-auto max-w-3xl rounded-panel border-2 border-brand-red/20 bg-white p-6 shadow-brand sm:p-10"
      >
        <div className="flex items-center gap-3 text-green-700">
          <CheckCircle2 className="h-10 w-10" aria-hidden="true" />
          <span className="text-sm font-bold uppercase tracking-widest">Order Saved</span>
        </div>
        <h2 id="order-confirmation-heading" className="mt-3 font-serif text-3xl font-semibold text-brand-ink sm:text-4xl">
          Your order is saved with Al Aziz.
        </h2>
        <p className="mt-3 text-base leading-relaxed text-brand-muted">
          Your order has been saved to our system with reference{" "}
          <strong data-testid="order-reference" className="text-brand-ink">{order.orderNumber}</strong>.
          Tap the WhatsApp button below to send your order to our team —{" "}
          <strong>the restaurant confirms your order on WhatsApp</strong>.
        </p>

        <div className="mt-6 rounded-2xl bg-brand-cream p-5">
          <div className="flex flex-wrap justify-between gap-2 border-b border-brand-line pb-3 text-sm font-bold text-brand-ink">
            <span>{order.items.reduce((s, i) => s + i.quantity, 0)} item(s)</span>
            <span>Subtotal: {formatPkr(order.subtotalPkr)}</span>
          </div>
          <ul className="mt-3 space-y-2 text-sm text-brand-ink">
            {order.items.map((it, idx) => (
              <li key={`${it.menuItemId}-${idx}`} className="flex justify-between gap-4">
                <span>
                  {it.quantity} × {it.nameEn} ({portionLabel(it.portion)})
                </span>
                <span className="font-semibold">{formatPkr(it.lineTotalPkr)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex justify-between border-t border-brand-line pt-3 text-base font-bold text-brand-red">
            <span>Total (food)</span>
            <span>{formatPkr(order.totalPkr)}</span>
          </div>
          {order.orderType === "delivery" && order.deliveryFeePkr === null ? (
            <p className="mt-2 text-xs font-semibold text-brand-muted">
              Delivery charges: To be confirmed on WhatsApp
            </p>
          ) : null}
        </div>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <a
            href={savedOrder.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="send-whatsapp-button"
            className="inline-flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-full bg-[#25d366] px-6 text-base font-extrabold text-brand-ink shadow-md transition hover:bg-[#1ebe5b]"
          >
            <MessageCircle className="h-5 w-5" />
            Send Order on WhatsApp
          </a>
          <Link
            href="/menu"
            className="inline-flex min-h-[56px] items-center justify-center rounded-full border-2 border-brand-red px-6 text-base font-bold text-brand-red hover:bg-brand-cream"
          >
            Back to Menu
          </Link>
        </div>
        <p className="mt-4 text-xs text-brand-muted">
          Please click “Send Order on WhatsApp” and press Send in WhatsApp so our kitchen can confirm your order.
        </p>
      </section>
    );
  }

  return (
    <div className="grid gap-5 sm:gap-6 lg:grid-cols-[1.2fr_1fr] lg:gap-8">
      <aside
        aria-label="Order summary"
        className="card-3d h-fit rounded-panel p-4 sm:p-6 lg:order-2 lg:sticky lg:top-28 lg:p-6"
      >
        <div className="flex items-center justify-between gap-2"><h2 className="font-serif text-lg font-semibold text-brand-ink sm:text-2xl">Order Summary</h2><span className="rounded-full bg-brand-cream px-2.5 py-0.5 text-xs font-bold text-brand-red">{(() => { const n = hydrated ? items.reduce((s, i) => s + i.quantity, 0) : 0; return `${n} ${n === 1 ? "item" : "items"}`; })()}</span></div>
        {hydrated && items.length > 0 ? (
          <>
            <ul className="mt-2.5 divide-y divide-brand-line/70">
              {items.map((i) => (
                <li key={i.key} className="flex items-center gap-2.5 py-2 sm:py-2.5">
                  <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-brand-cream sm:h-14 sm:w-14">
                    <Image src={i.imageUrl} alt={i.nameEn} fill sizes="56px" className="object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-brand-ink">
                      {i.nameEn} <span className="text-brand-muted">({portionLabel(i.portion)})</span>
                    </p>
                    <p className="text-xs text-brand-muted">
                      {i.quantity} × {formatPkr(i.unitPricePkr)}
                    </p>
                    {i.instructions ? (
                      <p className="mt-0.5 text-xs italic text-brand-muted">“{i.instructions}”</p>
                    ) : null}
                  </div>
                  <p className="text-sm font-bold text-brand-ink">{formatPkr(i.unitPricePkr * i.quantity)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2 border-t border-brand-line pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="font-medium text-brand-muted">Subtotal</dt>
                <dd data-testid="checkout-subtotal" className="font-bold text-brand-ink">
                  {formatPkr(totals.subtotalPkr)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="font-medium text-brand-muted">Delivery Charges</dt>
                <dd className="font-semibold text-brand-ink">
                  {orderType === "delivery"
                    ? settings.deliveryFeePkr === null
                      ? "Confirmed on WhatsApp"
                      : formatPkr(settings.deliveryFeePkr)
                    : formatPkr(0)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-brand-line pt-3 text-lg font-extrabold text-brand-red">
                <dt>Total Amount</dt>
                <dd data-testid="checkout-total">{formatPkr(totals.totalPkr)}</dd>
              </div>
            </dl>
            {orderType === "delivery" && settings.deliveryFeePkr === null ? (
              <p className="mt-2 text-xs text-brand-muted">
                Delivery charges are confirmed on WhatsApp by our team.
              </p>
            ) : null}
          </>
        ) : (
          <div className="mt-5 text-center">
            <p className="text-sm text-brand-muted">Your cart is empty.</p>
            <Link
              href="/menu"
              className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-brand-red px-5 text-sm font-bold text-white"
            >
              Add Dishes from Menu
            </Link>
          </div>
        )}
      </aside>
      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        data-testid="checkout-form"
        className="card-3d rounded-panel p-4 sm:p-8 lg:order-1"
      >
        <h2 className="font-serif text-2xl font-semibold text-brand-ink sm:text-3xl">Your Details</h2>

        {serverError ? (
          <div
            role="alert"
            data-testid="checkout-error"
            className="mt-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-brand-red-dark"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{serverError}</span>
          </div>
        ) : null}

        <fieldset className="mt-6">
          <legend className="text-sm font-bold text-brand-ink">Order Type</legend>
          <div className="mt-2.5 grid grid-cols-3 gap-2.5">
            {(
              [
                { value: "delivery", label: "Home Delivery", disabled: !settings.deliveryEnabled },
                { value: "takeaway", label: "Takeaway", disabled: false },
                { value: "dine_in", label: "Dine In", disabled: false }
              ] as const
            ).map((opt) => (
              <label
                key={opt.value}
                className={cn(
                  "flex min-h-[50px] cursor-pointer items-center justify-center rounded-xl border-2 px-1 text-center font-bold transition",
                  orderType === opt.value
                    ? "border-brand-red bg-brand-red text-white shadow-[0_3px_0_0_#7c070d]"
                    : "border-brand-line bg-brand-cream text-brand-ink hover:border-brand-red",
                  "text-[11px] min-[380px]:text-xs sm:text-sm has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-red",
                  opt.disabled && "cursor-not-allowed opacity-50"
                )}
              >
                <input
                  type="radio"
                  value={opt.value}
                  disabled={opt.disabled}
                  {...register("orderType")}
                  className="sr-only"
                />
                {opt.label}
              </label>
            ))}
          </div>
          {errors.orderType ? (
            <p role="alert" className="mt-2 text-sm font-semibold text-brand-red">{errors.orderType.message}</p>
          ) : null}
        </fieldset>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="customerName" className="block text-sm font-bold text-brand-ink">
              Customer Name <span className="text-brand-red">*</span>
            </label>
            <input
              id="customerName"
              type="text"
              autoComplete="name"
              data-testid="checkout-name"
              placeholder="Your full name"
              {...register("customerName")}
              className="mt-1.5 min-h-[48px] w-full rounded-xl border-2 border-brand-line bg-brand-cream/50 px-3.5 text-base text-brand-ink focus:border-brand-red focus:outline-none"
            />
            {errors.customerName ? (
              <p data-testid="error-customerName" role="alert" className="mt-1.5 text-xs font-semibold text-brand-red">
                {errors.customerName.message}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="customerPhone" className="block text-sm font-bold text-brand-ink">
              Mobile Number <span className="text-brand-red">*</span>
            </label>
            <input
              id="customerPhone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              data-testid="checkout-phone"
              placeholder="03XXXXXXXXX"
              dir="ltr"
              {...register("customerPhone")}
              className="mt-1.5 min-h-[48px] w-full rounded-xl border-2 border-brand-line bg-brand-cream/50 px-3.5 text-base text-brand-ink focus:border-brand-red focus:outline-none"
            />
            {errors.customerPhone ? (
              <p data-testid="error-customerPhone" role="alert" className="mt-1.5 text-xs font-semibold text-brand-red">
                {errors.customerPhone.message}
              </p>
            ) : (
              <p className="mt-1.5 text-xs text-brand-muted">Format: 03XXXXXXXXX</p>
            )}
          </div>
        </div>

        {orderType === "delivery" ? (
          <div
            data-testid="delivery-fields"
            className="mt-6 space-y-5 rounded-2xl border border-brand-line bg-brand-cream/60 p-4 sm:p-5"
          >
            <div>
              <label htmlFor="deliveryAddress" className="block text-sm font-bold text-brand-ink">
                Delivery Address <span className="text-brand-red">*</span>
              </label>
              <input
                id="deliveryAddress"
                type="text"
                autoComplete="street-address"
                data-testid="checkout-address"
                placeholder="House / street number, block, street name"
                {...register("deliveryAddress")}
                className="mt-1.5 min-h-[48px] w-full rounded-xl border-2 border-brand-line bg-white px-3.5 text-base text-brand-ink focus:border-brand-red focus:outline-none"
              />
              {errors.deliveryAddress ? (
                <p data-testid="error-deliveryAddress" role="alert" className="mt-1.5 text-xs font-semibold text-brand-red">
                  {errors.deliveryAddress.message}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="deliveryArea" className="block text-sm font-bold text-brand-ink">
                Area / Locality <span className="text-brand-muted font-normal">(optional)</span>
              </label>
              <input
                id="deliveryArea"
                type="text"
                data-testid="checkout-area"
                placeholder="e.g. Farid Town, College Road, Multan Road"
                {...register("deliveryArea")}
                className="mt-1.5 min-h-[48px] w-full rounded-xl border-2 border-brand-line bg-white px-3.5 text-base text-brand-ink focus:border-brand-red focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="deliveryInstructions" className="block text-sm font-bold text-brand-ink">
                Delivery Instructions <span className="text-brand-muted font-normal">(optional)</span>
              </label>
              <textarea
                id="deliveryInstructions"
                rows={2}
                data-testid="checkout-delivery-instructions"
                placeholder="Landmark, gate colour, call on arrival..."
                {...register("deliveryInstructions")}
                className="mt-1.5 w-full rounded-xl border-2 border-brand-line bg-white px-3.5 py-2.5 text-sm text-brand-ink focus:border-brand-red focus:outline-none"
              />
            </div>
          </div>
        ) : null}

        <div className="mt-6">
          <label htmlFor="customerNotes" className="block text-sm font-bold text-brand-ink">
            Additional Instructions <span className="text-brand-muted font-normal">(optional)</span>
          </label>
          <textarea
            id="customerNotes"
            rows={3}
            data-testid="checkout-notes"
            placeholder="Anything else our kitchen should know about this order?"
            {...register("customerNotes")}
            className="mt-1.5 w-full rounded-xl border-2 border-brand-line bg-brand-cream/50 px-3.5 py-2.5 text-sm text-brand-ink focus:border-brand-red focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          data-testid="place-order-button"
          className="btn-3d-red mt-6 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-brand-red text-base font-extrabold text-white hover:bg-brand-red-dark disabled:opacity-60 disabled:shadow-none sm:text-lg"
        >
          <ShoppingBag className="h-5 w-5" />
          {isSubmitting ? "Saving your order..." : "Place Order"}
        </button>
        <p className="mt-3 text-center text-xs text-brand-muted">
          Your order is saved first. You will then send it on WhatsApp to confirm with the restaurant.
        </p>
      </form>
    </div>
  );
}
