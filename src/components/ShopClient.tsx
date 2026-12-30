"use client";

import React, { useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { PRODUCT_FORMS } from "@/lib/format";
import { getDictionary } from "@/lib/i18n";
import type { Category, Product, StoreSettings } from "@/lib/types";
import { useLocale } from "@/store/useLocaleStore";
import { ProductCard } from "./ProductCard";
import { Quick3DModal } from "./Quick3DModal";

export function ShopClient({
  settings,
  categories,
  initialProducts,
  initialCategory = "all",
  initialSearch = "",
  initialRx = "all",
  initialForm = "all",
}: {
  settings: StoreSettings;
  categories: Category[];
  initialProducts: Product[];
  initialCategory?: string;
  initialSearch?: string;
  initialRx?: string;
  initialForm?: string;
}) {
  const { locale } = useLocale();
  const t = getDictionary(locale).shop;
  const catTr = getDictionary(locale).categoryNames;
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState(initialCategory);
  const [rx, setRx] = useState<"all" | "rx" | "otc">(
    initialRx === "rx" || initialRx === "otc" ? initialRx : "all"
  );
  const [form, setForm] = useState(initialForm);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState<"featured" | "price_asc" | "price_desc" | "name">(
    "featured"
  );
  const [inspectProduct, setInspectProduct] = useState<Product | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = initialProducts.filter((p) => {
      if (category !== "all" && p.category_slug !== category) return false;
      if (form !== "all" && p.form !== form) return false;
      if (rx === "rx" && !p.requires_rx) return false;
      if (rx === "otc" && p.requires_rx) return false;
      if (inStockOnly && p.stock <= 0) return false;
      if (q) {
        const hay = [
          p.name,
          p.brand,
          p.sku,
          p.active_ingredient,
          p.short_description,
          p.category_name ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sort === "price_asc") sorted.sort((a, b) => a.price - b.price);
    else if (sort === "price_desc") sorted.sort((a, b) => b.price - a.price);
    else if (sort === "name") sorted.sort((a, b) => a.name.localeCompare(b.name));
    else sorted.sort((a, b) => Number(b.is_featured) - Number(a.is_featured));
    return sorted;
  }, [initialProducts, search, category, rx, form, inStockOnly, sort]);

  const hasFilters =
    search.trim() !== "" ||
    category !== "all" ||
    rx !== "all" ||
    form !== "all" ||
    inStockOnly;

  const resetAll = () => {
    setSearch("");
    setCategory("all");
    setRx("all");
    setForm("all");
    setInStockOnly(false);
    setSort("featured");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
            {t.eyebrow}
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
            {t.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t.showingPrefix} {filtered.length} {t.showingMid} {initialProducts.length} {t.showingSuffix}
          </p>
        </div>

        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full rounded-full border border-slate-200 bg-white py-2.5 pr-9 pl-10 text-sm text-slate-900 shadow-xs outline-none focus:border-teal-400 focus:ring-4 focus:ring-teal-500/10"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Category Pills */}
      <div className="no-scrollbar mt-6 flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
        <button
          type="button"
          onClick={() => setCategory("all")}
          className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition ${
            category === "all"
              ? "bg-[#0B1F23] text-white"
              : "border border-slate-200 bg-white text-slate-700 hover:border-teal-300"
          }`}
        >
          {t.allCount} ({initialProducts.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.slug)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition ${
              category === cat.slug
                ? "bg-teal-600 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:border-teal-300"
            }`}
          >
            {catTr[cat.slug]?.name || cat.name}
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          {t.refine}
        </span>

        <select
          value={rx}
          onChange={(e) => setRx(e.target.value as "all" | "rx" | "otc")}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-teal-400"
          aria-label="Filter by prescription requirement"
        >
          <option value="all">{t.allRxOtc}</option>
          <option value="otc">{t.otcOnly}</option>
          <option value="rx">{t.rxOnly}</option>
        </select>

        <select
          value={form}
          onChange={(e) => setForm(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-teal-400"
          aria-label="Filter by packaging form"
        >
          <option value="all">{t.allForms}</option>
          {PRODUCT_FORMS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>

        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="accent-teal-600"
          />
          {t.inStockOnly}
        </label>

        <div className="ml-auto flex items-center gap-2">
          {hasFilters && (
            <button
              type="button"
              onClick={resetAll}
              className="text-xs font-semibold text-rose-600 hover:underline"
            >
              {t.reset}
            </button>
          )}
          <select
            value={sort}
            onChange={(e) =>
              setSort(
                e.target.value as
                  | "featured"
                  | "price_asc"
                  | "price_desc"
                  | "name"
              )
            }
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-teal-400"
            aria-label="Sort products"
          >
            <option value="featured">{t.sortFeatured}</option>
            <option value="price_asc">{t.sortLowHigh}</option>
            <option value="price_desc">{t.sortHighLow}</option>
            <option value="name">{t.sortName}</option>
          </select>
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-slate-300 bg-white p-14 text-center">
          <p className="text-base font-bold text-slate-800">
            {t.emptyTitle}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {t.emptyDesc}
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="mt-5 rounded-full bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
          >
            {t.clearBtn}
          </button>
        </div>
      ) : (
        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              settings={settings}
              onInspect3D={setInspectProduct}
            />
          ))}
        </div>
      )}

      <Quick3DModal
        product={inspectProduct}
        settings={settings}
        onClose={() => setInspectProduct(null)}
      />
    </div>
  );
}
