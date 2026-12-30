"use client";

import React from "react";
import Link from "next/link";
import { Box, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { discountPercent, formatCurrency } from "@/lib/format";
import { getDictionary } from "@/lib/i18n";
import type { Product, StoreSettings } from "@/lib/types";
import { buildProductWhatsAppUrl } from "@/lib/whatsapp";
import { useCartStore } from "@/store/useCartStore";
import { useLocale } from "@/store/useLocaleStore";
import { FormIllustration } from "./three/FormIllustration";
import { Button } from "./ui/button";
import { WhatsAppIcon } from "./WhatsAppIcon";

export function ProductCard({
  product,
  settings,
  onInspect3D,
}: {
  product: Product;
  settings: StoreSettings;
  onInspect3D?: (product: Product) => void;
}) {
  const { locale } = useLocale();
  const t = getDictionary(locale).card;
  const addItem = useCartStore((s) => s.addItem);
  const sym = settings.currency_symbol || "₹";
  const off = discountPercent(product.price, product.mrp);
  const outOfStock = product.stock <= 0;
  const waUrl = buildProductWhatsAppUrl(product, 1, settings);

  return (
    <article className="group flex flex-col rounded-3xl border border-slate-200/80 bg-white p-3 shadow-sm shadow-slate-900/[0.03] transition-all duration-300 hover:-translate-y-1 hover:border-teal-200 hover:shadow-xl hover:shadow-teal-900/[0.07]">
      <div className="relative">
        <Link href={`/product/${product.slug}`} className="block">
          {product.image_url ? (
            <div className="relative flex h-44 w-full items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-slate-50 via-white to-teal-50/30 p-3">
              <img
                src={product.image_url}
                alt={product.name}
                className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
                loading="lazy"
              />
              {product.requires_rx && (
                <span className="absolute top-3 left-3 z-20 inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-rose-700 uppercase">
                  {t.rxRequired}
                </span>
              )}
            </div>
          ) : (
            <FormIllustration
              form={product.form}
              accentColor={product.accent_color}
              brand={product.brand}
              name={product.name}
              dosage={product.dosage}
              requiresRx={product.requires_rx}
            />
          )}
        </Link>

        {off > 0 && (
          <span className="absolute top-3 right-3 z-20 rounded-full bg-[#0B1F23] px-2.5 py-0.5 text-[10px] font-bold text-teal-200">
            {off}% {t.off}
          </span>
        )}

        {onInspect3D && (
          <button
            type="button"
            onClick={() => onInspect3D(product)}
            className="absolute right-3 bottom-3 z-20 inline-flex items-center gap-1 rounded-full border border-slate-200/90 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm backdrop-blur transition hover:border-teal-300 hover:text-teal-700"
            aria-label={`Inspect ${product.name} in 3D`}
          >
            <Box className="h-3 w-3 text-teal-600" />
            3D
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col px-2 pt-3 pb-1">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="truncate font-semibold tracking-wide text-teal-700 uppercase">
            {product.brand}
          </span>
          <span
            className={`shrink-0 font-medium ${
              outOfStock
                ? "text-rose-600"
                : product.stock <= product.low_stock_threshold
                  ? "text-amber-600"
                  : "text-emerald-600"
            }`}
          >
            {outOfStock
              ? t.outOfStock
              : product.stock <= product.low_stock_threshold
                ? `${t.onlyLeftPrefix} ${product.stock} ${t.onlyLeftSuffix}`
                : t.inStock}
          </span>
        </div>

        <Link
          href={`/product/${product.slug}`}
          className="mt-1 line-clamp-1 text-base font-bold text-slate-900 transition group-hover:text-teal-700"
        >
          {product.name}
        </Link>
        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
          {product.dosage} · {product.pack_size}
        </p>

        <div className="mt-auto pt-4">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-extrabold text-slate-900">
              {formatCurrency(product.price, sym)}
            </span>
            {product.mrp > product.price && (
              <span className="text-xs text-slate-400 line-through">
                {formatCurrency(product.mrp, sym)}
              </span>
            )}
          </div>

          <div className="mt-3 flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              disabled={outOfStock}
              onClick={() => {
                addItem(product, 1);
                toast.success(`Added ${product.name}`);
              }}
              className="flex-1"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              {t.add}
            </Button>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Order instantly on WhatsApp"
              aria-label={`Order ${product.name} on WhatsApp`}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 transition hover:bg-emerald-600 hover:text-white"
            >
              <WhatsAppIcon className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
