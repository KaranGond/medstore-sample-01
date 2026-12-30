"use client";

import React from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/format";
import { getDictionary } from "@/lib/i18n";
import type { StoreSettings } from "@/lib/types";
import { buildCartWhatsAppUrl } from "@/lib/whatsapp";
import {
  getCartCount,
  getCartSubtotal,
  useCartHydrated,
  useCartStore,
} from "@/store/useCartStore";
import { useLocale } from "@/store/useLocaleStore";
import { Button } from "./ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "./ui/sheet";
import { WhatsAppIcon } from "./WhatsAppIcon";

export function CartDrawer({ settings }: { settings: StoreSettings }) {
  const { locale } = useLocale();
  const t = getDictionary(locale).cartDrawer;
  const items = useCartStore((s) => s.items);
  const isOpen = useCartStore((s) => s.isOpen);
  const closeCart = useCartStore((s) => s.closeCart);
  const updateQty = useCartStore((s) => s.updateQty);
  const removeItem = useCartStore((s) => s.removeItem);
  const hydrated = useCartHydrated();

  const safeItems = hydrated ? items : [];
  const subtotal = getCartSubtotal(safeItems);
  const mrpTotal = safeItems.reduce(
    (sum, i) => sum + Math.max(i.mrp, i.price) * i.quantity,
    0
  );
  const mrpSavings = Math.max(0, Math.round((mrpTotal - subtotal) * 100) / 100);
  const count = getCartCount(safeItems);

  const sym = settings.currency_symbol || "₹";
  const freeAt = Number(settings.free_delivery_threshold || 699);
  const fee = Number(settings.delivery_fee || 49);
  const remaining = Math.max(0, freeAt - subtotal);
  const progress = freeAt > 0 ? Math.min(100, (subtotal / freeAt) * 100) : 100;

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && closeCart()}>
      <SheetContent side="right" className="p-0">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4 pr-14">
          <ShoppingBag className="h-5 w-5 text-teal-600" />
          <SheetTitle>{t.title}</SheetTitle>
          <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-700">
            {count}
          </span>
          <SheetDescription className="sr-only">
            Manage medicines and quantities before WhatsApp checkout.
          </SheetDescription>
        </div>

        {safeItems.length > 0 && freeAt > 0 && (
          <div className="border-b border-slate-100 bg-teal-50/50 px-5 py-3">
            <p className="text-xs font-medium text-teal-900">
              {remaining > 0
                ? `${t.freeMorePrefix} ${formatCurrency(remaining, sym)} ${t.freeMoreSuffix}`
                : t.freeUnlocked}
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-teal-100">
              <div
                className="h-full rounded-full bg-teal-600 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {safeItems.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <ShoppingBag className="h-8 w-8" />
              </div>
              <p className="mt-4 text-sm font-semibold text-slate-800">
                {t.emptyTitle}
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                {t.emptyDesc}
              </p>
              <Button asChild variant="primary" className="mt-5">
                <Link href="/shop" onClick={closeCart}>
                  {t.exploreBtn}
                </Link>
              </Button>
            </div>
          ) : (
            <ul className="space-y-3">
              {safeItems.map((item) => (
                <li
                  key={item.productId}
                  className="flex gap-3 rounded-2xl border border-slate-200/80 bg-white p-3"
                >
                  <div
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-[10px] font-extrabold text-white uppercase shadow-inner"
                    style={{ backgroundColor: item.accentColor || "#0D9488" }}
                  >
                    {item.form.slice(0, 4)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          href={`/product/${item.slug}`}
                          onClick={closeCart}
                          className="line-clamp-1 text-sm font-semibold text-slate-900 hover:text-teal-700"
                        >
                          {item.name}
                        </Link>
                        <p className="text-[11px] text-slate-500">
                          {item.dosage} · {item.packSize}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          removeItem(item.productId);
                          toast.info(`Removed ${item.name}`);
                        }}
                        className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    {item.requiresRx && (
                      <span className="mt-1 inline-block rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                        Rx
                      </span>
                    )}
                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50">
                        <button
                          type="button"
                          onClick={() => updateQty(item.productId, item.quantity - 1)}
                          className="p-1.5 text-slate-600 hover:text-slate-900"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-7 text-center text-xs font-bold text-slate-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.productId, item.quantity + 1)}
                          className="p-1.5 text-slate-600 hover:text-slate-900"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-sm font-bold text-slate-900">
                        {formatCurrency(item.price * item.quantity, sym)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {safeItems.length > 0 && (
          <div className="border-t border-slate-200 bg-slate-50/70 p-5">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>{t.subtotal}</span>
                <span>{formatCurrency(subtotal, sym)}</span>
              </div>
              {mrpSavings > 0 && (
                <div className="flex justify-between rounded-xl bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">
                  <span>{locale === "hi" ? "MRP पर आपकी बचत" : "Total Savings vs MRP"}</span>
                  <span>-{formatCurrency(mrpSavings, sym)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>{t.delivery}</span>
                <span>
                  {subtotal >= freeAt ? (
                    <span className="font-semibold text-emerald-700">{t.free}</span>
                  ) : (
                    formatCurrency(fee, sym)
                  )}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
                <span>{t.total}</span>
                <span>
                  {formatCurrency(subtotal + (subtotal >= freeAt ? 0 : fee), sym)}
                </span>
              </div>
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <Button asChild size="lg" className="w-full">
                <Link href="/cart" onClick={closeCart}>
                  {t.checkoutBtn}
                </Link>
              </Button>
              <Button asChild variant="whatsapp" size="lg" className="w-full">
                <a
                  href={buildCartWhatsAppUrl(safeItems, settings)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  {t.sendWaPrefix} {count} {count === 1 ? t.sendWaSingular : t.sendWaPlural}
                </a>
              </Button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
