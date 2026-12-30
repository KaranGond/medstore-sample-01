"use client";

import React, { useState } from "react";
import { CheckCircle2, Package, Search, Truck } from "lucide-react";
import { formatCurrency, formatDateTime, ORDER_STATUS_META } from "@/lib/format";
import { getDictionary } from "@/lib/i18n";
import type { Order, StoreSettings } from "@/lib/types";
import { buildGeneralWhatsAppUrl } from "@/lib/whatsapp";
import { useLocale } from "@/store/useLocaleStore";
import { WhatsAppIcon } from "./WhatsAppIcon";

const STEPS = [
  { key: "pending", label: "Placed" },
  { key: "confirmed", label: "Confirmed" },
  { key: "packed", label: "Packed" },
  { key: "out_for_delivery", label: "Dispatched" },
  { key: "completed", label: "Delivered" },
] as const;

export function TrackOrderClient({
  settings,
  initialCode = "",
}: {
  settings: StoreSettings;
  initialCode?: string;
}) {
  const { locale } = useLocale();
  const t = getDictionary(locale).trackPage;
  const [code, setCode] = useState(initialCode);
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const sym = settings.currency_symbol || "₹";

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setOrder(null);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/orders/track?code=${encodeURIComponent(code.trim())}&phone=${encodeURIComponent(phone.trim())}`
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Order not found");
        return;
      }
      setOrder(data.order);
    } catch {
      setError("Network error while looking up order.");
    } finally {
      setLoading(false);
    }
  };

  const activeIdx = order
    ? STEPS.findIndex((s) => s.key === order.status)
    : -1;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
          {t.eyebrow}
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
          {t.title}
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {t.subtitle}
        </p>
      </div>

      <form
        onSubmit={handleLookup}
        className="mt-8 grid gap-3 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-lg shadow-slate-900/[0.04] sm:grid-cols-12"
      >
        <input
          required
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder={t.codePlaceholder}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm uppercase outline-none focus:border-teal-500 focus:bg-white sm:col-span-5"
        />
        <input
          required
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder={t.phonePlaceholder}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:bg-white sm:col-span-4"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B1F23] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 sm:col-span-3"
        >
          <Search className="h-4 w-4" />
          {loading ? t.checking : t.trackBtn}
        </button>
      </form>

      {error && (
        <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-center text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {order && (
        <div className="mt-8 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xl shadow-slate-900/[0.04] sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
            <div>
              <span className="font-mono text-xs font-bold text-slate-500">
                ORDER ID
              </span>
              <h2 className="font-mono text-2xl font-extrabold text-slate-900">
                {order.order_code}
              </h2>
              <p className="text-xs text-slate-500">
                Placed on {formatDateTime(order.created_at)}
              </p>
            </div>
            <span
              className={`rounded-full border px-3.5 py-1.5 text-xs font-bold ${ORDER_STATUS_META[order.status].bg} ${ORDER_STATUS_META[order.status].text} ${ORDER_STATUS_META[order.status].border}`}
            >
              {ORDER_STATUS_META[order.status].label}
            </span>
          </div>

          {order.status !== "cancelled" ? (
            <div className="no-scrollbar my-8 overflow-x-auto pb-1">
              <div className="grid min-w-[300px] grid-cols-5 gap-1.5 sm:gap-2">
                {STEPS.map((st, idx) => {
                  const done = idx <= activeIdx;
                  return (
                    <div key={st.key} className="flex flex-col items-center text-center">
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition sm:h-9 sm:w-9 ${
                          done
                            ? "border-teal-600 bg-teal-600 text-white"
                            : "border-slate-200 bg-slate-50 text-slate-400"
                        }`}
                      >
                        {idx === 2 ? (
                          <Package className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        ) : idx === 3 ? (
                          <Truck className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        )}
                      </div>
                      <span
                        className={`mt-2 text-[10px] leading-tight font-semibold sm:text-[11px] ${
                          done ? "text-teal-900" : "text-slate-400"
                        }`}
                      >
                        {t.steps[idx] || st.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="my-6 rounded-2xl bg-rose-50 p-4 text-sm text-rose-800">
              This order was cancelled. Reach out on WhatsApp if you need help reordering.
            </div>
          )}

          <div className="space-y-2 border-t border-slate-100 pt-5">
            <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
              Items
            </h3>
            {order.items?.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between text-sm"
              >
                <span className="text-slate-700">
                  {item.product_name} × {item.quantity}
                </span>
                <span className="font-semibold text-slate-900">
                  {formatCurrency(item.line_total, sym)}
                </span>
              </div>
            ))}
            <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-base font-extrabold text-slate-900">
              <span>Total</span>
              <span>{formatCurrency(order.total, sym)}</span>
            </div>
          </div>

          <a
            href={buildGeneralWhatsAppUrl(
              settings,
              `Hello ${settings.store_name}, I'm checking on Order ${order.order_code}.`
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700"
          >
            <WhatsAppIcon className="h-4 w-4" />
            {t.askWaBtn}
          </a>
        </div>
      )}
    </div>
  );
}
