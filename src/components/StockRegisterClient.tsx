"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarCheck2,
  Download,
  FileSpreadsheet,
  Printer,
  QrCode,
  Search,
  ShieldCheck,
} from "lucide-react";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import type { Product, StoreSettings } from "@/lib/types";
import { useLocale } from "@/store/useLocaleStore";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

function csvEscape(v: string | number): string {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  return `"${s.replace(/"/g, '""')}"`;
}

export function StockRegisterClient({
  products,
  settings,
  lastUpdatedIso,
}: {
  products: Product[];
  settings: StoreSettings;
  lastUpdatedIso: string;
}) {
  const { locale } = useLocale();
  const hi = locale === "hi";
  const sym = settings.currency_symbol || "₹";

  const [search, setSearch] = useState("");
  const [rxFilter, setRxFilter] = useState<"all" | "rx" | "otc">("all");
  const [stockFilter, setStockFilter] = useState<"all" | "in" | "low" | "out">("all");

  const auditIso = settings.stock_last_audited_at || lastUpdatedIso;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (rxFilter === "rx" && !p.requires_rx) return false;
      if (rxFilter === "otc" && p.requires_rx) return false;
      if (stockFilter === "in" && p.stock <= 0) return false;
      if (stockFilter === "low" && (p.stock <= 0 || p.stock > p.low_stock_threshold))
        return false;
      if (stockFilter === "out" && p.stock > 0) return false;
      if (!q) return true;
      return `${p.name} ${p.active_ingredient} ${p.brand} ${p.sku} ${p.batch_no}`
        .toLowerCase()
        .includes(q);
    });
  }, [products, search, rxFilter, stockFilter]);

  const handleExportCsv = () => {
    const headers = [
      "SKU",
      "Product Name",
      "Generic / Active Ingredient",
      "Manufacturer / Brand",
      "Category",
      "Pack Size",
      "Batch No",
      "Expiry Date",
      "Available Stock",
      "PTR",
      "PTC (Selling Price)",
      "MRP",
      "Type",
    ];
    const rows = filtered.map((p) => [
      p.sku,
      p.name,
      p.active_ingredient,
      p.brand,
      p.category_name ?? "",
      p.pack_size,
      p.batch_no,
      p.expiry_date,
      p.stock,
      p.ptr,
      p.price,
      p.mrp,
      p.requires_rx ? "Rx" : "OTC",
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map(csvEscape).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `stock-register-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <div className="rounded-3xl border border-teal-200/80 bg-gradient-to-br from-white via-[#F4FAF9] to-emerald-50/40 p-5 shadow-xs sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800">
              <ShieldCheck className="h-3.5 w-3.5" />
              {hi
                ? "सार्वजनिक साप्ताहिक दवा स्टॉक रजिस्टर"
                : "Public Weekly Medicine Stock Register"}
            </span>
            <h1 className="pt-1 text-2xl font-extrabold tracking-tight text-[#0B1F23] sm:text-3xl">
              {settings.store_name}
            </h1>
            <p className="text-xs text-slate-600 sm:text-sm">
              {settings.store_address}
            </p>
          </div>

          <div className="print-hide flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleExportCsv}>
              <Download className="h-3.5 w-3.5" />
              {hi ? "CSV डाउनलोड" : "Export CSV"}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              {hi ? "प्रिंट / PDF" : "Print / PDF"}
            </Button>
            <Button asChild variant="primary" size="sm">
              <Link href="/qr-standee">
                <QrCode className="h-3.5 w-3.5" />
                {hi ? "काउंटर QR स्टैंडी" : "Counter QR Standee"}
              </Link>
            </Button>
          </div>
        </div>

        <dl className="mt-5 grid gap-3 border-t border-slate-200/80 pt-5 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-white/90 p-3.5 ring-1 ring-slate-200/70">
            <dt className="font-bold text-slate-500 uppercase">
              {hi ? "ड्रग लाइसेंस (Form 20/21)" : "Drug Licence (Form 20/21)"}
            </dt>
            <dd className="mt-1 font-mono font-bold text-slate-900">
              {settings.license_number}
            </dd>
            {settings.license_validity && (
              <dd className="mt-0.5 text-[11px] text-teal-700">
                {settings.license_validity}
              </dd>
            )}
          </div>
          <div className="rounded-2xl bg-white/90 p-3.5 ring-1 ring-slate-200/70">
            <dt className="font-bold text-slate-500 uppercase">
              {hi ? "पंजीकृत फ़ार्मासिस्ट" : "Registered Pharmacist"}
            </dt>
            <dd className="mt-1 font-bold text-slate-900">
              {settings.registered_pharmacist}
            </dd>
          </div>
          <div className="rounded-2xl bg-white/90 p-3.5 ring-1 ring-slate-200/70">
            <dt className="font-bold text-slate-500 uppercase">
              {hi ? "स्टोर श्रेणी व प्रोप्राइटर" : "Category & Proprietor"}
            </dt>
            <dd className="mt-1 font-bold text-slate-900">
              {settings.pharmacy_category || "Retail Pharmacy"}
            </dd>
            <dd className="mt-0.5 text-[11px] text-slate-600">
              {settings.store_proprietor}
            </dd>
          </div>
          <div className="rounded-2xl bg-emerald-50/80 p-3.5 ring-1 ring-emerald-200/80">
            <dt className="inline-flex items-center gap-1 font-bold text-emerald-800 uppercase">
              <CalendarCheck2 className="h-3.5 w-3.5" />
              {hi ? "अंतिम स्टॉक अपडेट" : "Last Stock Updated"}
            </dt>
            <dd className="mt-1 font-mono text-xs font-extrabold text-emerald-950">
              {formatDateTime(auditIso)}
            </dd>
            <dd className="mt-0.5 text-[11px] text-emerald-800">
              {hi
                ? `${products.length} सक्रिय SKU प्रकाशित`
                : `${products.length} active SKUs published`}
            </dd>
          </div>
        </dl>
      </div>

      {/* Filters */}
      <div className="print-hide mt-5 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              hi
                ? "दवा, जेनेरिक तत्व, बैच या निर्माता खोजें…"
                : "Search medicine, generic ingredient, batch, or brand…"
            }
            className="pl-9"
          />
        </div>
        <select
          value={rxFilter}
          onChange={(e) => setRxFilter(e.target.value as "all" | "rx" | "otc")}
          className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 outline-none focus:border-teal-500"
        >
          <option value="all">{hi ? "सभी (Rx व OTC)" : "All (Rx & OTC)"}</option>
          <option value="rx">{hi ? "पर्ची वाली (Rx)" : "Rx Only"}</option>
          <option value="otc">{hi ? "बिना पर्ची (OTC)" : "OTC Only"}</option>
        </select>
        <select
          value={stockFilter}
          onChange={(e) =>
            setStockFilter(e.target.value as "all" | "in" | "low" | "out")
          }
          className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 outline-none focus:border-teal-500"
        >
          <option value="all">{hi ? "सभी स्टॉक स्थिति" : "All Stock Levels"}</option>
          <option value="in">{hi ? "उपलब्ध (In Stock)" : "In Stock"}</option>
          <option value="low">{hi ? "कम स्टॉक (Low)" : "Low Stock"}</option>
          <option value="out">{hi ? "समाप्त (Out)" : "Out of Stock"}</option>
        </select>
      </div>

      {/* Transparency Table with PTR / PTC / MRP */}
      <div className="mt-5 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
            <FileSpreadsheet className="h-4 w-4 text-teal-600" />
            {hi
              ? `दिखाए गए रिकॉर्ड: ${filtered.length}`
              : `Showing ${filtered.length} record(s)`}
          </span>
          <span className="hidden sm:inline">
            PTR = Price to Retailer · PTC = Price to Consumer · MRP = Max Retail Price
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-bold tracking-wider text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">{hi ? "दवा / ब्रांड" : "Medicine / Brand"}</th>
                <th className="px-4 py-3">{hi ? "जेनेरिक तत्व" : "Generic / Active Ingredient"}</th>
                <th className="px-4 py-3">{hi ? "पैक" : "Pack Size"}</th>
                <th className="px-4 py-3">{hi ? "बैच / एक्सपायरी" : "Batch / Expiry"}</th>
                <th className="px-4 py-3 text-right">PTR</th>
                <th className="px-4 py-3 text-right">PTC</th>
                <th className="px-4 py-3 text-right">MRP</th>
                <th className="px-4 py-3 text-right">{hi ? "स्टॉक" : "Stock"}</th>
                <th className="px-4 py-3 text-center">{hi ? "प्रकार" : "Type"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <Link
                      href={`/product/${p.slug}`}
                      className="font-bold text-slate-900 hover:text-teal-700"
                    >
                      {p.name}
                    </Link>
                    <div className="text-[11px] text-slate-500">
                      {p.brand} · <span className="font-mono">{p.sku}</span>
                    </div>
                  </td>
                  <td className="max-w-[220px] px-4 py-3 text-slate-600">
                    {p.active_ingredient || "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    <div>{p.pack_size || "—"}</div>
                    <div className="text-[11px] text-slate-400">{p.dosage}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-600">
                    <div>{p.batch_no || "—"}</div>
                    <div className="text-slate-500">
                      {p.expiry_date ? formatDate(p.expiry_date) : "—"}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-slate-600">
                    {p.ptr > 0 ? formatCurrency(p.ptr, sym) : "—"}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-teal-800">
                    {formatCurrency(p.price, sym)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-slate-500">
                    {formatCurrency(p.mrp, sym)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        p.stock <= 0
                          ? "bg-rose-50 text-rose-700"
                          : p.stock <= p.low_stock_threshold
                            ? "bg-amber-50 text-amber-800"
                            : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {p.stock}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        p.requires_rx
                          ? "bg-rose-50 text-rose-700"
                          : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {p.requires_rx ? "Rx" : "OTC"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Compliance Disclaimer */}
      <p className="mt-5 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-[11px] leading-relaxed text-slate-500">
        {hi
          ? "नोट: यह सार्वजनिक स्टॉक व लाइसेंसिंग रजिस्टर UP FSDA पारदर्शिता दिशानिर्देशों के अनुरूप तैयार किया गया है। अंतिम जिला-स्तरीय प्रारूप की पुष्टि अपने ज़िला ड्रग इंस्पेक्टर (District Drug Inspector) या केमिस्ट एसोसिएशन से अवश्य करें। दिखाए गए प्रारंभिक मान डेमो डेटा हैं।"
          : "Disclaimer: This public stock & licensing register is structured in line with UP FSDA pharmacy website disclosure practices (licence display, pharmacist details, weekly stock timestamp, and PTR/PTC/MRP rates for hospital-attached/retail transparency). This is a public disclosure portal — not an autonomous e-pharmacy licence. Always cross-verify exact district-specific formatting with your local District Drug Inspector."}
      </p>
    </div>
  );
}
