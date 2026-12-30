"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgePercent,
  CheckCircle2,
  FlaskConical,
  Search,
  ShieldAlert,
  ShoppingBag,
} from "lucide-react";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/format";
import type { Product, StoreSettings } from "@/lib/types";
import { buildProductWhatsAppUrl } from "@/lib/whatsapp";
import { useCartStore } from "@/store/useCartStore";
import { useLocale } from "@/store/useLocaleStore";
import { SavingsCalculator } from "./SavingsCalculator";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { WhatsAppIcon } from "./WhatsAppIcon";

function baseSaltKey(ingredient: string): string {
  return ingredient
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/\bip\b|\bbp\b|\busp\b/g, "")
    .replace(/[^a-z0-9+]+/g, " ")
    .trim();
}

const QUICK_SALTS = [
  "Paracetamol",
  "Metformin",
  "Rosuvastatin",
  "Cetirizine",
  "Pantoprazole",
  "Vitamin D3",
  "Omega-3",
];

export function SubstituteFinderClient({
  products,
  settings,
}: {
  products: Product[];
  settings: StoreSettings;
}) {
  const { locale } = useLocale();
  const hi = locale === "hi";
  const addItem = useCartStore((s) => s.addItem);
  const sym = settings.currency_symbol || "₹";
  const [query, setQuery] = useState("");

  // Group products sharing identical normalized active salt
  const saltGroups = useMemo(() => {
    const map = new Map<string, { saltLabel: string; items: Product[] }>();
    for (const p of products) {
      if (!p.active_ingredient?.trim()) continue;
      const key = baseSaltKey(p.active_ingredient);
      if (!key) continue;
      const existing = map.get(key);
      if (existing) {
        existing.items.push(p);
      } else {
        map.set(key, { saltLabel: p.active_ingredient, items: [p] });
      }
    }
    const q = query.trim().toLowerCase();
    return Array.from(map.values())
      .map((g) => ({
        ...g,
        items: [...g.items].sort((a, b) => a.price - b.price),
      }))
      .filter((g) => {
        if (!q) return g.items.length >= 2;
        return g.items.some((p) =>
          `${p.name} ${p.active_ingredient} ${p.brand} ${p.sku}`
            .toLowerCase()
            .includes(q)
        );
      })
      .sort((a, b) => b.items.length - a.items.length);
  }, [products, query]);

  const matchingFlat = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter((p) =>
        `${p.name} ${p.active_ingredient} ${p.brand} ${p.sku}`
          .toLowerCase()
          .includes(q)
      )
      .sort((a, b) => a.price - b.price);
  }, [products, query]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Hero */}
      <div className="rounded-[2rem] border border-teal-200/80 bg-gradient-to-br from-white via-[#F2FAF8] to-emerald-50/60 p-6 shadow-xs sm:p-10">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
          <BadgePercent className="h-3.5 w-3.5" />
          {hi
            ? "जेनेरिक साल्ट खोज व बचत तुलना"
            : "Generic Salt Search & Substitute Finder"}
        </span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0B1F23] sm:text-4xl">
          {hi
            ? "एक ही साल्ट की सस्ती जेनेरिक दवा खोजें"
            : "Find affordable same-salt generic alternatives"}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
          {hi
            ? "ब्रांड नाम या साल्ट (जैसे Paracetamol, Metformin, Rosuvastatin, Cetirizine) से खोजें और हमारे लाइव स्टॉक में कीमतों की तुलना करें।"
            : "Search by brand name or active chemical salt (like Paracetamol, Metformin, Rosuvastatin, Cetirizine) to compare identical compositions and save vs branded MRP."}
        </p>

        <div className="relative mt-6 max-w-2xl">
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              hi
                ? "दवा का नाम या साल्ट लिखें (जैसे Paracetamol, Metformin)…"
                : "Type brand name or active salt (e.g. Paracetamol, Metformin)…"
            }
            className="h-12 rounded-full bg-white pl-11 text-sm shadow-md shadow-teal-900/5"
          />
        </div>

        <div className="no-scrollbar mt-4 flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
          <span className="shrink-0 text-xs font-semibold text-slate-500">
            {hi ? "लोकप्रिय साल्ट:" : "Popular salts:"}
          </span>
          {QUICK_SALTS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setQuery(s)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                query.toLowerCase() === s.toLowerCase()
                  ? "bg-teal-600 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-teal-300"
              }`}
            >
              {s}
            </button>
          ))}
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="shrink-0 text-xs font-semibold text-rose-600 hover:underline"
            >
              {hi ? "साफ़ करें" : "Clear"}
            </button>
          )}
        </div>
      </div>

      {/* Safety Notice */}
      <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <span>
          {hi
            ? "महत्वपूर्ण सलाह: किसी भी ब्रांडेड दवा को जेनेरिक विकल्प से बदलने से पहले अपने डॉक्टर या पंजीकृत फ़ार्मासिस्ट से पुष्टि अवश्य करें।"
            : "Clinical safety notice: Same-salt comparisons are informational. Always confirm any brand-to-generic substitution with your prescribing doctor or licensed pharmacist."}
        </span>
      </div>

      {/* Same-Salt Side-by-Side Comparison Groups */}
      <div className="mt-8 space-y-6">
        <div className="flex items-end justify-between gap-2">
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
            <FlaskConical className="h-5 w-5 text-teal-600" />
            {query
              ? hi
                ? `"${query}" के लिए परिणाम`
                : `Salt matches for "${query}"`
              : hi
                ? "उपलब्ध समान-साल्ट तुलनाएँ"
                : "Verified Same-Salt Comparisons in Stock"}
          </h2>
          <Link
            href="/stock-register"
            className="hidden items-center gap-1 text-xs font-semibold text-teal-700 hover:underline sm:inline-flex"
          >
            {hi ? "पूरा स्टॉक रजिस्टर" : "Full Stock Register"}{" "}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {saltGroups.length === 0 ? (
          matchingFlat.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
              {hi
                ? "कोई मिलता-जुलता साल्ट नहीं मिला। व्हाट्सएप पर हमारे फ़ार्मासिस्ट से पूछें!"
                : "No direct matches in current catalog. Ask our pharmacist on WhatsApp to source the exact generic salt!"}
            </div>
          ) : null
        ) : (
          saltGroups.map((group) => {
            const cheapest = group.items[0];
            const highest = group.items[group.items.length - 1];
            const maxRef = Math.max(highest.mrp, highest.price);
            const saveVsMax = Math.max(0, maxRef - cheapest.price);
            const savePct =
              maxRef > 0 ? Math.round((saveVsMax / maxRef) * 100) : 0;

            return (
              <div
                key={group.saltLabel}
                className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5">
                  <div>
                    <div className="text-[10px] font-bold tracking-wider text-teal-700 uppercase">
                      {hi ? "समान सक्रिय साल्ट" : "Active Salt Composition"}
                    </div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      {group.saltLabel}
                    </h3>
                  </div>
                  {saveVsMax > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {hi
                        ? `${formatCurrency(saveVsMax, sym)} तक बचत (${savePct}%)`
                        : `Save up to ${formatCurrency(saveVsMax, sym)} (${savePct}%)`}
                    </span>
                  )}
                </div>

                <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
                  {group.items.map((p, idx) => {
                    const isLowest = idx === 0 && group.items.length > 1;
                    const offMrp =
                      p.mrp > p.price
                        ? Math.round(((p.mrp - p.price) / p.mrp) * 100)
                        : 0;
                    return (
                      <div
                        key={p.id}
                        className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                          isLowest
                            ? "border-emerald-300 bg-emerald-50/40 ring-1 ring-emerald-200"
                            : "border-slate-200 bg-white"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold tracking-wider text-teal-700 uppercase">
                              {p.brand}
                            </span>
                            {isLowest && (
                              <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                {hi ? "सबसे किफ़ायती" : "Lowest Cost"}
                              </span>
                            )}
                          </div>
                          <Link
                            href={`/product/${p.slug}`}
                            className="mt-1 block text-base font-bold text-slate-900 hover:text-teal-700"
                          >
                            {p.name}
                          </Link>
                          <p className="text-xs text-slate-500">
                            {p.dosage} · {p.pack_size}
                          </p>
                          {p.requires_rx && (
                            <span className="mt-1.5 inline-block rounded bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                              Rx Required
                            </span>
                          )}
                        </div>

                        <div className="mt-4">
                          <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-extrabold text-slate-900">
                              {formatCurrency(p.price, sym)}
                            </span>
                            {p.mrp > p.price && (
                              <>
                                <span className="text-xs text-slate-400 line-through">
                                  MRP {formatCurrency(p.mrp, sym)}
                                </span>
                                <span className="text-[11px] font-bold text-emerald-700">
                                  -{offMrp}%
                                </span>
                              </>
                            )}
                          </div>
                          <div className="mt-3 flex gap-2">
                            <Button
                              type="button"
                              size="sm"
                              disabled={p.stock <= 0}
                              onClick={() => {
                                addItem(p, 1);
                                toast.success(`Added ${p.name}`);
                              }}
                              className="flex-1"
                            >
                              <ShoppingBag className="h-3.5 w-3.5" />
                              {hi ? "जोड़ें" : "Add"}
                            </Button>
                            <Button asChild variant="whatsapp" size="sm">
                              <a
                                href={buildProductWhatsAppUrl(p, 1, settings)}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Order ${p.name} on WhatsApp`}
                              >
                                <WhatsAppIcon className="h-4 w-4" />
                              </a>
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Savings Calculator */}
      <div className="mt-14">
        <SavingsCalculator settings={settings} />
      </div>
    </div>
  );
}
