"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Clock,
  FileText,
  PackageCheck,
  Search,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import type { Category, Product, StoreSettings } from "@/lib/types";
import { buildCartWhatsAppUrl } from "@/lib/whatsapp";
import { useCartHydrated, useCartStore } from "@/store/useCartStore";
import { useLocale } from "@/store/useLocaleStore";
import { CategoryIcon } from "./CategoryIcon";
import { PharmacyDossierCard } from "./PharmacyDossierCard";
import { ProductCard } from "./ProductCard";
import { QualityAssuranceStrip } from "./QualityAssuranceStrip";
import { Quick3DModal } from "./Quick3DModal";
import { SavingsCalculator } from "./SavingsCalculator";
import { WhatsAppIcon } from "./WhatsAppIcon";

const HeroPharmacyScene = dynamic(
  () =>
    import("./three/HeroPharmacyScene").then((m) => m.HeroPharmacyScene),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[320px] w-full items-center justify-center min-[420px]:h-[380px] sm:h-[460px] lg:h-[520px] xl:h-[580px]">
        <div className="h-44 w-44 animate-pulse rounded-full bg-teal-100/60 blur-xl sm:h-56 sm:w-56" />
      </div>
    ),
  }
);

const MolecularCanvas = dynamic(
  () => import("./three/MolecularCanvas").then((m) => m.MolecularCanvas),
  { ssr: false }
);

export function HomeClient({
  settings,
  categories,
  featured,
  stats,
}: {
  settings: StoreSettings;
  categories: Category[];
  featured: Product[];
  stats: { productCount: number; categoryCount: number };
}) {
  const router = useRouter();
  const { locale } = useLocale();
  const dict = getDictionary(locale);
  const [searchQuery, setSearchQuery] = useState("");
  const [inspectProduct, setInspectProduct] = useState<Product | null>(null);
  const items = useCartStore((s) => s.items);
  const hydrated = useCartHydrated();
  const waUrl = buildCartWhatsAppUrl(hydrated ? items : [], settings);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/shop?search=${encodeURIComponent(q)}` : "/shop");
  };

  const pillarIcons = [BadgeCheck, Truck, ShieldCheck, Clock];
  const stepIcons = [FileText, WhatsAppIcon, PackageCheck];

  return (
    <div className="overflow-x-clip">
      {/* HERO SECTION */}
      <section className="relative clinical-grid border-b border-slate-200/60 bg-gradient-to-b from-white via-[#F4FAF9] to-[#F6FAF9]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-96 w-[760px] -translate-x-1/2 rounded-full bg-teal-200/35 blur-3xl"
        />

        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 md:py-14 lg:grid-cols-12 lg:gap-6 lg:px-8">
          <div className="relative z-10 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200/80 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-teal-800 shadow-xs">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {dict.hero.badge}
            </div>

            <h1 className="mt-5 text-[30px] leading-[1.12] font-extrabold tracking-tight text-[#0B1F23] min-[420px]:text-4xl sm:text-5xl xl:text-[56px] xl:leading-[1.06]">
              {dict.hero.titleStart}{" "}
              <span className="bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">
                {dict.hero.titleHighlight}
              </span>{" "}
              {dict.hero.titleEnd}
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              {settings.store_tagline}
            </p>

            {/* Instant Search Bar */}
            <form
              onSubmit={handleSearch}
              className="mt-7 flex max-w-xl items-center gap-2 rounded-full border border-slate-200 bg-white p-1.5 shadow-lg shadow-slate-900/[0.04] focus-within:border-teal-400 focus-within:ring-4 focus-within:ring-teal-500/10"
            >
              <Search className="ml-3 h-4 w-4 shrink-0 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={dict.hero.searchPlaceholder}
                className="w-full bg-transparent py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400"
                aria-label={dict.hero.searchPlaceholder}
              />
              <button
                type="submit"
                className="shrink-0 rounded-full bg-[#0B1F23] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-teal-800"
              >
                {dict.hero.searchBtn}
              </button>
            </form>

            {/* Hero Actions */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-full bg-teal-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-teal-600/20 transition hover:bg-teal-700"
              >
                {dict.hero.shopBtn}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-600 hover:text-white"
              >
                <WhatsAppIcon className="h-4 w-4" />
                {dict.hero.orderWaBtn}
              </a>
              <Link
                href="/substitutes"
                className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-800 transition hover:bg-teal-600 hover:text-white"
              >
                {locale === "hi" ? "सस्ते जेनेरिक खोजें" : "Find Generic Substitutes"}
              </Link>
              <Link
                href="/prescription"
                className="inline-flex items-center gap-1.5 px-2 py-2 text-sm font-semibold text-slate-700 transition hover:text-teal-700"
              >
                <FileText className="h-4 w-4 text-teal-600" />
                {dict.hero.uploadRxBtn}
              </Link>
            </div>

            {/* Trust Stats */}
            <div className="mt-8 grid max-w-md grid-cols-3 gap-4 border-t border-slate-200/80 pt-6">
              <div>
                <div className="text-xl font-extrabold text-slate-900">
                  {stats.productCount}+
                </div>
                <div className="text-xs text-slate-500">{dict.hero.statSkus}</div>
              </div>
              <div>
                <div className="text-xl font-extrabold text-slate-900">
                  {stats.categoryCount}
                </div>
                <div className="text-xs text-slate-500">{dict.hero.statDepts}</div>
              </div>
              <div>
                <div className="text-xl font-extrabold text-slate-900">
                  {dict.hero.statReplyVal}
                </div>
                <div className="text-xs text-slate-500">{dict.hero.statReply}</div>
              </div>
            </div>
          </div>

          <div className="relative lg:col-span-6">
            <HeroPharmacyScene />
          </div>
        </div>
      </section>

      {/* TRUST PILLARS */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {dict.pillars.map((item, idx) => {
            const Icon = pillarIcons[idx] || BadgeCheck;
            const desc =
              "descPrefix" in item
                ? `${item.descPrefix} ${settings.currency_symbol}${settings.free_delivery_threshold} ${item.descSuffix}`
                : item.desc;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">{item.title}</h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                    {desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
              {dict.departments.eyebrow}
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {dict.departments.title}
            </h2>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-800"
          >
            {dict.departments.viewAll}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => {
            const tr = dict.categoryNames[cat.slug];
            return (
              <Link
                key={cat.id}
                href={`/shop?category=${encodeURIComponent(cat.slug)}`}
                className="group flex items-start gap-4 rounded-3xl border border-slate-200/80 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-lg hover:shadow-teal-900/[0.06]"
              >
                <span
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm transition-transform group-hover:scale-105"
                  style={{ backgroundColor: cat.accent_color || "#0D9488" }}
                >
                  <CategoryIcon name={cat.icon} className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-teal-700">
                      {tr ? tr.name : cat.name}
                    </h3>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      {cat.product_count ?? 0}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                    {tr ? tr.description : cat.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
              {dict.featured.eyebrow}
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {dict.featured.title}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {dict.featured.subtitleStart}{" "}
              <strong className="text-slate-700">{dict.featured.subtitleBadge}</strong>{" "}
              {dict.featured.subtitleEnd}
            </p>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition hover:border-teal-300 hover:text-teal-700"
          >
            {dict.featured.browsePrefix} {stats.productCount} {dict.featured.browseSuffix}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              settings={settings}
              onInspect3D={setInspectProduct}
            />
          ))}
        </div>
      </section>

      {/* WHO-GMP & QUALITY ASSURANCE STRIP */}
      <QualityAssuranceStrip />

      {/* MONTHLY SAVINGS CALCULATOR */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <SavingsCalculator settings={settings} />
      </section>

      {/* OFFICIAL PHARMACY DOSSIER & LICENSING CARD */}
      <PharmacyDossierCard settings={settings} />

      {/* WHATSAPP PRESCRIPTION BANNER WITH 3D MOLECULAR BACKDROP */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2.25rem] bg-gradient-to-br from-[#0B1F23] via-[#0F3136] to-[#0D4F4A] px-6 py-12 text-white shadow-2xl sm:px-12 sm:py-16">
          <MolecularCanvas />
          <div className="relative z-10 grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-teal-300/30 bg-white/10 px-3.5 py-1 text-xs font-semibold text-teal-200 backdrop-blur">
                <WhatsAppIcon className="h-3.5 w-3.5 text-emerald-400" />
                {dict.rxBanner.badge}
              </span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                {dict.rxBanner.title}
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-teal-100/80 sm:text-base">
                {dict.rxBanner.desc}
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/prescription"
                  className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#0B1F23] transition hover:bg-teal-50"
                >
                  <FileText className="h-4 w-4 text-teal-700" />
                  {dict.rxBanner.uploadBtn}
                </Link>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-bold text-white transition hover:bg-emerald-400"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  {dict.rxBanner.waBtn} ({settings.whatsapp_display})
                </a>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 lg:col-span-5 lg:grid-cols-1">
              {dict.rxBanner.steps.map((s, idx) => {
                const _unused = stepIcons[idx];
                void _unused;
                return (
                  <div
                    key={s.step}
                    className="flex items-start gap-3.5 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md"
                  >
                    <span className="font-mono text-xs font-bold text-teal-300">
                      {s.step}
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-white">{s.title}</h3>
                      <p className="mt-0.5 text-xs text-teal-100/75">{s.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <Quick3DModal
        product={inspectProduct}
        settings={settings}
        onClose={() => setInspectProduct(null)}
      />
    </div>
  );
}
