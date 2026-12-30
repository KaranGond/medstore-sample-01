"use client";

import React, { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
} from "lucide-react";
import { formatCurrency } from "@/lib/format";
import type { Order, OrderType, PaymentMethod, StoreSettings } from "@/lib/types";
import {
  getCartSubtotal,
  useCartHydrated,
  useCartStore,
} from "@/store/useCartStore";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { WhatsAppIcon } from "./WhatsAppIcon";

const checkoutFormSchema = z
  .object({
    customer_name: z.string().trim().min(2, "Please enter your full name"),
    customer_phone: z
      .string()
      .trim()
      .min(8, "Enter a valid WhatsApp / phone number")
      .max(20),
    customer_email: z
      .string()
      .trim()
      .email("Enter a valid email address")
      .or(z.literal("")),
    order_type: z.enum(["delivery", "pickup"]),
    delivery_address: z.string().trim().max(400),
    city: z.string().trim().max(80),
    pincode: z.string().trim().max(16),
    payment_method: z.enum(["cod", "upi_whatsapp", "pay_at_store"]),
    prescription_note: z.string().trim().max(600),
  })
  .superRefine((val, ctx) => {
    if (val.order_type === "delivery" && val.delivery_address.length < 5) {
      ctx.addIssue({
        code: "custom",
        path: ["delivery_address"],
        message: "Delivery address is required for home delivery",
      });
    }
  });

type CheckoutFormValues = z.infer<typeof checkoutFormSchema>;

export function CartCheckoutClient({ settings }: { settings: StoreSettings }) {
  const items = useCartStore((s) => s.items);
  const updateQty = useCartStore((s) => s.updateQty);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clearCart);
  const hydrated = useCartHydrated();

  const safeItems = hydrated ? items : [];
  const subtotal = getCartSubtotal(safeItems);

  const sym = settings.currency_symbol || "₹";
  const freeAt = Number(settings.free_delivery_threshold || 699);
  const baseFee = Number(settings.delivery_fee || 49);

  const [copied, setCopied] = useState(false);
  const [serverError, setServerError] = useState("");
  const [success, setSuccess] = useState<{
    order: Order;
    whatsappUrl: string;
    whatsappMessage: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      customer_name: "",
      customer_phone: "",
      customer_email: "",
      order_type: "delivery",
      delivery_address: "",
      city: "",
      pincode: "",
      payment_method: "upi_whatsapp",
      prescription_note: "",
    },
  });

  const orderType = watch("order_type");
  const paymentMethod = watch("payment_method");

  const deliveryFee =
    orderType === "pickup" || subtotal >= freeAt || safeItems.length === 0
      ? 0
      : baseFee;
  const total = Math.round((subtotal + deliveryFee) * 100) / 100;
  const hasRx = safeItems.some((i) => i.requiresRx);

  const onSubmit = async (values: CheckoutFormValues) => {
    setServerError("");
    if (safeItems.length === 0) return;

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          items: safeItems.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Could not place your order.";
        setServerError(msg);
        toast.error(msg);
        return;
      }
      setSuccess(data);
      clearCart();
      toast.success(`Order ${data.order.order_code} placed! Opening WhatsApp…`);
      window.open(data.whatsappUrl, "_blank", "noopener,noreferrer");
    } catch {
      const msg = "Network error while saving order. Please retry.";
      setServerError(msg);
      toast.error(msg);
    }
  };

  if (success) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
        <div className="rounded-[2rem] border border-emerald-200 bg-white p-8 text-center shadow-xl shadow-emerald-900/5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <p className="mt-4 text-xs font-bold tracking-wider text-emerald-700 uppercase">
            Order Saved to Pharmacy Desk
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900">
            Thank you, {success.order.customer_name}!
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Your order code is{" "}
            <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-mono font-bold text-slate-900">
              {success.order.order_code}
            </span>
            . Total:{" "}
            <span className="font-bold text-slate-900">
              {formatCurrency(success.order.total, sym)}
            </span>
            . If WhatsApp did not open automatically (browser popup blocker), tap the green button below — all {success.order.items?.length ?? 0} product(s) are already included.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button asChild variant="whatsapp" size="lg">
              <a
                href={success.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <WhatsAppIcon className="h-5 w-5" />
                Open WhatsApp to Send Order
              </a>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => {
                navigator.clipboard.writeText(success.whatsappMessage);
                setCopied(true);
                toast.success("Receipt copied to clipboard");
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              <Copy className="h-4 w-4" />
              {copied ? "Copied!" : "Copy Receipt"}
            </Button>
          </div>

          <pre className="mt-6 max-h-56 overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left font-mono text-xs whitespace-pre-wrap text-slate-700">
            {success.whatsappMessage}
          </pre>

          <div className="mt-6 flex justify-center gap-6 text-sm font-semibold">
            <Link
              href={`/track?code=${encodeURIComponent(success.order.order_code)}`}
              className="text-teal-700 hover:underline"
            >
              Track Order Status →
            </Link>
            <Link href="/shop" className="text-slate-600 hover:text-slate-900">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (hydrated && safeItems.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
          Your cart is empty
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Add medicines, supplements, or diagnostic devices to check out with instant WhatsApp confirmation.
        </p>
        <Button asChild variant="primary" size="lg" className="mt-6">
          <Link href="/shop">Browse Medicines</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
          Checkout
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
          Complete order & send on WhatsApp
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Validated live with Zod + React Hook Form, stored in SQLite, and handed off straight to{" "}
          <span className="font-mono text-emerald-700">wa.me</span>.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-8 lg:grid-cols-12" noValidate>
        <div className="space-y-6 lg:col-span-7">
          {hasRx && (
            <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <p className="font-bold">Prescription (Rx) item in your cart</p>
                <p className="mt-0.5 text-xs text-rose-800/90">
                  After submitting, please attach a clear photo of your valid doctor&apos;s prescription inside the WhatsApp chat so our pharmacist can verify and dispatch.
                </p>
              </div>
            </div>
          )}

          {/* Fulfillment */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">1. Fulfillment Method</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(
                [
                  {
                    id: "delivery" as OrderType,
                    icon: Truck,
                    title: "Home Delivery",
                    sub:
                      subtotal >= freeAt
                        ? "FREE express shipping"
                        : `${formatCurrency(baseFee, sym)} (Free over ${formatCurrency(freeAt, sym)})`,
                  },
                  {
                    id: "pickup" as OrderType,
                    icon: Store,
                    title: "Store Pickup",
                    sub: "FREE · Ready in 20 mins",
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    setValue("order_type", opt.id, { shouldValidate: true })
                  }
                  className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                    orderType === opt.id
                      ? "border-teal-600 bg-teal-50/70 ring-1 ring-teal-600"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <opt.icon className="h-5 w-5 text-teal-700" />
                  <div>
                    <div className="text-sm font-bold text-slate-900">{opt.title}</div>
                    <div className="text-xs text-slate-500">{opt.sub}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Contact & Address */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">2. Contact & Address</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="customer_name">Full Name *</Label>
                <Input
                  id="customer_name"
                  placeholder="e.g. Aarav Nair"
                  aria-invalid={Boolean(errors.customer_name)}
                  {...register("customer_name")}
                />
                {errors.customer_name && (
                  <p className="text-xs font-medium text-rose-600">
                    {errors.customer_name.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="customer_phone">WhatsApp / Phone Number *</Label>
                <Input
                  id="customer_phone"
                  type="tel"
                  placeholder="e.g. 9876543210"
                  aria-invalid={Boolean(errors.customer_phone)}
                  {...register("customer_phone")}
                />
                {errors.customer_phone && (
                  <p className="text-xs font-medium text-rose-600">
                    {errors.customer_phone.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="customer_email">Email (optional)</Label>
                <Input
                  id="customer_email"
                  type="email"
                  placeholder="you@example.com"
                  aria-invalid={Boolean(errors.customer_email)}
                  {...register("customer_email")}
                />
                {errors.customer_email && (
                  <p className="text-xs font-medium text-rose-600">
                    {errors.customer_email.message}
                  </p>
                )}
              </div>

              {orderType === "delivery" && (
                <>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="delivery_address">Street Address / Apartment *</Label>
                    <Input
                      id="delivery_address"
                      placeholder="Flat / House No., Building, Landmark"
                      aria-invalid={Boolean(errors.delivery_address)}
                      {...register("delivery_address")}
                    />
                    {errors.delivery_address && (
                      <p className="text-xs font-medium text-rose-600">
                        {errors.delivery_address.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="city">City</Label>
                    <Input id="city" placeholder="Bengaluru" {...register("city")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pincode">PIN Code</Label>
                    <Input id="pincode" placeholder="560001" {...register("pincode")} />
                  </div>
                </>
              )}

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="prescription_note">
                  Pharmacist / Prescription Note (optional)
                </Label>
                <Textarea
                  id="prescription_note"
                  rows={3}
                  placeholder="Preferred delivery slot, substitute preference, or prescription reference…"
                  {...register("prescription_note")}
                />
              </div>
            </div>
          </div>

          {/* Payment */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">3. Payment Preference</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {[
                { id: "upi_whatsapp", label: "UPI via WhatsApp", sub: "QR shared on chat" },
                { id: "cod", label: "Cash on Delivery", sub: "Pay when delivered" },
                { id: "pay_at_store", label: "Pay at Counter", sub: "For pickup orders" },
              ].map((pm) => (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() =>
                    setValue("payment_method", pm.id as PaymentMethod)
                  }
                  className={`rounded-2xl border p-3.5 text-left transition ${
                    paymentMethod === pm.id
                      ? "border-teal-600 bg-teal-50/70 ring-1 ring-teal-600"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900">{pm.label}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">{pm.sub}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-lg shadow-slate-900/[0.04]">
            <h2 className="text-base font-bold text-slate-900">Order Summary</h2>
            <ul className="mt-4 max-h-80 space-y-3 overflow-y-auto pr-1">
              {safeItems.map((item) => (
                <li
                  key={item.productId}
                  className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/60 p-3"
                >
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[9px] font-bold text-white uppercase"
                    style={{ backgroundColor: item.accentColor || "#0D9488" }}
                  >
                    {item.form.slice(0, 4)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-slate-900">
                      {item.name}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {formatCurrency(item.price, sym)} each
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateQty(item.productId, item.quantity - 1)}
                        className="rounded-full border border-slate-200 bg-white p-1 text-slate-600"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="text-xs font-bold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.productId, item.quantity + 1)}
                        className="rounded-full border border-slate-200 bg-white p-1 text-slate-600"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId)}
                        className="ml-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    {formatCurrency(item.price * item.quantity, sym)}
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal, sym)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{orderType === "pickup" ? "Store Pickup" : "Delivery Fee"}</span>
                <span>
                  {deliveryFee === 0 ? (
                    <span className="font-semibold text-emerald-700">FREE</span>
                  ) : (
                    formatCurrency(deliveryFee, sym)
                  )}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-extrabold text-slate-900">
                <span>Total</span>
                <span>{formatCurrency(total, sym)}</span>
              </div>
            </div>

            {serverError && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {serverError}
              </div>
            )}

            <Button
              type="submit"
              variant="whatsapp"
              size="lg"
              disabled={isSubmitting || safeItems.length === 0}
              className="mt-5 w-full"
            >
              <WhatsAppIcon className="h-5 w-5" />
              {isSubmitting ? "Saving Order…" : "Place Order & Send on WhatsApp"}
            </Button>
            <p className="mt-3 text-center text-[11px] text-slate-500">
              Instant handoff to {settings.store_name} ({settings.whatsapp_display})
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
