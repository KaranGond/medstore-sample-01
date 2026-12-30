"use client";

import React, { useState } from "react";
import { Calculator, TrendingDown } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import type { StoreSettings } from "@/lib/types";
import { buildGeneralWhatsAppUrl } from "@/lib/whatsapp";
import { useLocale } from "@/store/useLocaleStore";
import { Button } from "./ui/button";
import { WhatsAppIcon } from "./WhatsAppIcon";

const PRESETS = [
  { id: "diabetes", labelEn: "Diabetes & Cardiac", labelHi: "शुगर व हृदय", amount: 3500, pct: 68 },
  { id: "vitamins", labelEn: "Daily Vitamins", labelHi: "विटामिन व केयर", amount: 1800, pct: 52 },
  { id: "family", labelEn: "Family Monthly Kit", labelHi: "पारिवारिक मासिक किट", amount: 5000, pct: 62 },
] as const;

export function SavingsCalculator({ settings }: { settings: StoreSettings }) {
  const { locale } = useLocale();
  const hi = locale === "hi";
  const sym = settings.currency_symbol || "₹";
  const [monthlyBill, setMonthlyBill] = useState(3500);
  const [savingPct, setSavingPct] = useState(65);

  const monthlySaved = Math.round((monthlyBill * savingPct) / 100);
  const genericCost = Math.max(0, monthlyBill - monthlySaved);
  const yearlySaved = monthlySaved * 12;

  const waUrl = buildGeneralWhatsAppUrl(
    settings,
    `Hello *${settings.store_name}*, my current monthly medicine bill is approx *${formatCurrency(monthlyBill, sym)}*. Please check same-salt generic alternatives and estimated savings!`
  );

  return (
    <div className="overflow-hidden rounded-[2rem] border border-emerald-200/80 bg-gradient-to-br from-[#0B1F23] via-[#0F3136] to-[#0D4F4A] p-6 text-white shadow-2xl sm:p-8 lg:p-10">
      <div className="grid items-center gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/30 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-200">
            <Calculator className="h-3.5 w-3.5" />
            {hi ? "मासिक दवा बिल बचत कैलकुलेटर" : "Monthly Medicine Savings Calculator"}
          </span>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
            {hi
              ? "जेनेरिक विकल्प से आप कितना बचा सकते हैं?"
              : "See how much you could save on monthly medicines"}
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-teal-100/80 sm:text-sm">
            {hi
              ? "अपना अनुमानित मासिक दवा खर्च चुनें और ब्रांडेड MRP व जेनेरिक कीमत में संभावित अंतर देखें।"
              : "Slide to match your current monthly pharmacy bill to compare typical branded MRP against generic same-salt pricing."}
          </p>

          {/* Presets */}
          <div className="mt-5 flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setMonthlyBill(p.amount);
                  setSavingPct(p.pct);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  monthlyBill === p.amount && savingPct === p.pct
                    ? "bg-white text-[#0B1F23]"
                    : "border border-white/20 bg-white/10 text-teal-100 hover:bg-white/20"
                }`}
              >
                {hi ? p.labelHi : p.labelEn}
              </button>
            ))}
          </div>

          {/* Sliders */}
          <div className="mt-6 space-y-5">
            <div>
              <div className="flex justify-between text-xs font-semibold text-teal-100">
                <span>
                  {hi ? "मासिक ब्रांडेड दवा खर्च" : "Current Monthly Branded Bill"}
                </span>
                <span className="font-mono text-base font-extrabold text-white">
                  {formatCurrency(monthlyBill, sym)}
                </span>
              </div>
              <input
                type="range"
                min={500}
                max={25000}
                step={250}
                value={monthlyBill}
                onChange={(e) => setMonthlyBill(Number(e.target.value))}
                className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-full bg-white/20 accent-emerald-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-teal-100">
                <span>
                  {hi ? "अनुमानित जेनेरिक बचत %" : "Illustrative Generic Saving %"}
                </span>
                <span className="font-mono font-bold text-emerald-300">
                  {savingPct}%
                </span>
              </div>
              <input
                type="range"
                min={30}
                max={80}
                step={5}
                value={savingPct}
                onChange={(e) => setSavingPct(Number(e.target.value))}
                className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-full bg-white/20 accent-teal-300"
              />
            </div>
          </div>

          <p className="mt-4 text-[11px] text-teal-100/60">
            {hi
              ? "*उदाहरण अनुमान मात्र। वास्तविक बचत दवा के साल्ट, ब्रांड और उपलब्धता के अनुसार अलग हो सकती है।"
              : "*Illustrative estimate based on typical generic-vs-MRP differences (up to 50%–80% on select molecules). Actual savings vary by prescribed medicine."}
          </p>
        </div>

        {/* Result Panel */}
        <div className="rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur-md lg:col-span-5">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-emerald-300 uppercase">
            <TrendingDown className="h-4 w-4" />
            {hi ? "आपकी अनुमानित बचत" : "Your Estimated Savings"}
          </div>

          <div className="mt-2 text-4xl font-extrabold tracking-tight text-white">
            {formatCurrency(yearlySaved, sym)}
            <span className="ml-1.5 text-sm font-medium text-teal-200">
              / {hi ? "वर्ष" : "year"}
            </span>
          </div>
          <p className="mt-1 text-xs text-emerald-200">
            ≈ {formatCurrency(monthlySaved, sym)} {hi ? "प्रति माह बचत" : "saved every month"}
          </p>

          {/* Visual Comparison Bars */}
          <div className="mt-6 space-y-3 text-xs">
            <div>
              <div className="mb-1 flex justify-between text-teal-100">
                <span>{hi ? "ब्रांडेड MRP" : "Branded MRP"}</span>
                <span className="font-mono font-bold">
                  {formatCurrency(monthlyBill, sym)}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-white/15">
                <div className="h-full w-full rounded-full bg-rose-400/80" />
              </div>
            </div>
            <div>
              <div className="mb-1 flex justify-between text-teal-100">
                <span>{hi ? "अनुमानित जेनेरिक खर्च" : "Est. Generic Cost"}</span>
                <span className="font-mono font-bold text-emerald-300">
                  {formatCurrency(genericCost, sym)}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                  style={{ width: `${Math.max(8, 100 - savingPct)}%` }}
                />
              </div>
            </div>
          </div>

          <Button asChild variant="whatsapp" size="lg" className="mt-6 w-full">
            <a href={waUrl} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon className="h-4 w-4" />
              {hi
                ? "मासिक सूची व्हाट्सएप पर जाँचें"
                : "Check My Monthly List on WhatsApp"}
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
}
