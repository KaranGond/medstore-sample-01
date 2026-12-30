"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FlaskConical,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import { toast } from "sonner";
import { discountPercent, formatCurrency, formatDate } from "@/lib/format";
import { getDictionary } from "@/lib/i18n";
import type { Product, StoreSettings } from "@/lib/types";
import { buildProductWhatsAppUrl } from "@/lib/whatsapp";
import { useCartStore } from "@/store/useCartStore";
import { useLocale } from "@/store/useLocaleStore";
import { PincodeChecker } from "./PincodeChecker";
import { ProductCard } from "./ProductCard";
import { WhatsAppIcon } from "./WhatsAppIcon";

const ProductModelViewer = dynamic(
  () =>
    import("./three/ProductModelViewer").then((m) => m.ProductModelViewer),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[420px] items-center justify-center rounded-3xl border border-slate-200 bg-white text-sm text-slate-500">
        Loading interactive 3D studio viewer…
      </div>
    ),
  }
);

export function ProductDetailClient({
  product,
  alternatives = [],
  related,
  settings,
}: {
  product: Product;
  alternatives?: Product[];
  related: Product[];
  settings: StoreSettings;
}) {
  const { locale } = useLocale();
  const t = getDictionary(locale).product;
  const addItem = useCartStore((s) => s.addItem);
  const [qty, setQty] = useState(1);
  const [mediaMode, setMediaMode] = useState<"3d" | "photo">(
    product.image_url ? "photo" : "3d"
  );
  const sym = settings.currency_symbol || "₹";
  const off = discountPercent(product.price, product.mrp);
  const waUrl = buildProductWhatsAppUrl(product, qty, settings);
  const outOfStock = product.stock <= 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center gap-2 text-xs text-slate-500">
        <Link
          href="/shop"
          className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-teal-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t.back}
        </Link>
        <span>/</span>
        {product.category_name && (
          <>
            <Link
              href={`/shop?category=${encodeURIComponent(product.category_slug || "")}`}
              className="hover:text-teal-700"
            >
              {product.category_name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="truncate text-slate-800">{product.name}</span>
      </div>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Product Photo / 3D Interactive Studio Model */}
        <div className="lg:col-span-6">
          {product.image_url && (
            <div className="mb-3 inline-flex rounded-full border border-slate-200 bg-white p-1 text-xs font-bold shadow-xs">
              <button
                type="button"
                onClick={() => setMediaMode("photo")}
                className={`rounded-full px-3.5 py-1.5 transition ${
                  mediaMode === "photo"
                    ? "bg-[#0B1F23] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {locale === "hi" ? "उत्पाद फ़ोटो" : "Product Photo"}
              </button>
              <button
                type="button"
                onClick={() => setMediaMode("3d")}
                className={`rounded-full px-3.5 py-1.5 transition ${
                  mediaMode === "3d"
                    ? "bg-teal-600 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {locale === "hi" ? "3D मॉडल देखें" : "3D Studio View"}
              </button>
            </div>
          )}

          {product.image_url && mediaMode === "photo" ? (
            <div className="flex h-[320px] w-full items-center justify-center overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs min-[420px]:h-[380px] sm:h-[460px] lg:h-[520px]">
              <img
                src={product.image_url}
                alt={product.name}
                className="h-full w-full object-contain"
              />
            </div>
          ) : (
            <ProductModelViewer
              name={product.name}
              brand={product.brand}
              dosage={product.dosage}
              packSize={product.pack_size}
              sku={product.sku}
              form={product.form}
              accentColor={product.accent_color}
              requiresRx={product.requires_rx}
              heightClassName="h-[320px] min-[420px]:h-[380px] sm:h-[460px] lg:h-[520px]"
            />
          )}
          <p className="mt-3 text-center text-xs text-slate-500">
            Live Three.js render generated directly from inventory SKU{" "}
            <span className="font-mono font-semibold text-slate-700">
              {product.sku}
            </span>
            . Drag to rotate, scroll to zoom, or click Inspect.
          </p>
        </div>

        {/* Product Details & Buy Controls */}
        <div className="lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold tracking-wide text-teal-800 uppercase">
              {product.brand}
            </span>
            {product.requires_rx ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">
                <AlertTriangle className="h-3.5 w-3.5" />
                {t.rxBadge}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {t.otcBadge}
              </span>
            )}
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            {product.name}
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500">
            {product.dosage} · {product.pack_size}
          </p>

          <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
            {product.description || product.short_description}
          </p>

          {/* Price Block */}
          <div className="mt-6 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-extrabold text-slate-900">
                {formatCurrency(product.price, sym)}
              </span>
              {product.mrp > product.price && (
                <>
                  <span className="text-base text-slate-400 line-through">
                    {formatCurrency(product.mrp, sym)}
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                    Save {off}%
                  </span>
                </>
              )}
              <span
                className={`ml-auto text-xs font-bold ${
                  outOfStock
                    ? "text-rose-600"
                    : product.stock <= product.low_stock_threshold
                      ? "text-amber-600"
                      : "text-emerald-700"
                }`}
              >
                {outOfStock
                  ? "Out of stock"
                  : `${product.stock} unit(s) available`}
              </span>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="rounded-full p-2 text-slate-600 hover:bg-white hover:text-slate-900"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-9 text-center text-sm font-bold text-slate-900">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQty((q) => Math.min(Math.max(1, product.stock), q + 1))
                  }
                  className="rounded-full p-2 text-slate-600 hover:bg-white hover:text-slate-900"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={() => {
                  addItem(product, qty);
                  toast.success(`Added ${qty} × ${product.name} to cart`);
                }}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#0B1F23] px-6 py-3 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-45"
              >
                <ShoppingBag className="h-4 w-4" />
                {t.addToCart}
              </button>

              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700 sm:w-auto"
              >
                <WhatsAppIcon className="h-4 w-4" />
                {t.buyWa}
              </a>
            </div>
          </div>

          {/* Same-Salt Generic Substitute Callout */}
          {alternatives.length > 0 && (
            <div className="mt-5 rounded-3xl border border-emerald-200 bg-emerald-50/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-extrabold text-emerald-900">
                  {locale === "hi"
                    ? "समान साल्ट का किफ़ायती विकल्प उपलब्ध!"
                    : "Same-Salt Generic Alternative Available!"}
                </div>
                <Link
                  href="/substitutes"
                  className="text-[11px] font-bold text-teal-800 hover:underline"
                >
                  {locale === "hi" ? "तुलना देखें →" : "Compare all →"}
                </Link>
              </div>
              <div className="mt-2.5 space-y-2">
                {alternatives.map((alt) => {
                  const save = Math.max(0, product.price - alt.price);
                  return (
                    <div
                      key={alt.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white p-3 ring-1 ring-emerald-200/80"
                    >
                      <div className="min-w-0">
                        <Link
                          href={`/product/${alt.slug}`}
                          className="text-sm font-bold text-slate-900 hover:text-teal-700"
                        >
                          {alt.name}
                        </Link>
                        <div className="text-[11px] text-slate-500">
                          {alt.brand} · {alt.pack_size}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-base font-extrabold text-emerald-800">
                          {formatCurrency(alt.price, sym)}
                        </div>
                        {save > 0 && (
                          <div className="text-[11px] font-bold text-emerald-700">
                            {locale === "hi"
                              ? `${formatCurrency(save, sym)} सस्ता!`
                              : `Save ${formatCurrency(save, sym)}!`}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Pincode Delivery Checker */}
          <div className="mt-5">
            <PincodeChecker />
          </div>

          {/* Clinical Spec Grid */}
          <dl className="mt-6 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5">
              <dt className="text-slate-500">{t.activeIngredient}</dt>
              <dd className="mt-1 font-semibold text-slate-900">
                {product.active_ingredient || "—"}
              </dd>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5">
              <dt className="text-slate-500">{t.batchNo}</dt>
              <dd className="mt-1 font-mono font-semibold text-slate-900">
                {product.batch_no || "—"}
              </dd>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5">
              <dt className="text-slate-500">{t.expiryDate}</dt>
              <dd className="mt-1 font-semibold text-slate-900">
                {product.expiry_date ? formatDate(product.expiry_date) : "—"}
              </dd>
            </div>
          </dl>

          {/* Usage & Safety */}
          <div className="mt-6 space-y-3">
            {product.usage_instructions && (
              <div className="rounded-2xl border border-teal-100 bg-teal-50/50 p-4">
                <h2 className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-teal-900 uppercase">
                  <FlaskConical className="h-3.5 w-3.5 text-teal-700" />
                  {t.directions}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-teal-950/80">
                  {product.usage_instructions}
                </p>
              </div>
            )}
            {product.side_effects && (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
                <h2 className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-700 uppercase">
                  <ShieldCheck className="h-3.5 w-3.5 text-slate-500" />
                  {t.safety}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {product.side_effects}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="text-xl font-extrabold text-slate-900">
            Related in {product.category_name}
          </h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} settings={settings} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
