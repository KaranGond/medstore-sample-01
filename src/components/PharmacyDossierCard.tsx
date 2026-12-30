"use client";

import React, { useState } from "react";
import {
  BadgeCheck,
  Building2,
  Check,
  Copy,
  FileBadge2,
  Globe,
  ShieldCheck,
  UserCheck,
  Utensils,
} from "lucide-react";
import { toast } from "sonner";
import { getDictionary } from "@/lib/i18n";
import type { StoreSettings } from "@/lib/types";
import { useLocale } from "@/store/useLocaleStore";

export function PharmacyDossierCard({ settings }: { settings: StoreSettings }) {
  const { locale } = useLocale();
  const t = getDictionary(locale).dossier;
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const items = [
    {
      key: "subdomain",
      label: t.fields.subdomain,
      value: settings.pharmacy_subdomain,
      icon: Globe,
      mono: true,
    },
    {
      key: "drugLicense",
      label: t.fields.drugLicense,
      value: settings.license_number,
      icon: FileBadge2,
      mono: true,
    },
    {
      key: "pharmacist",
      label: t.fields.pharmacist,
      value: settings.registered_pharmacist,
      icon: UserCheck,
      mono: false,
    },
    {
      key: "proprietor",
      label: t.fields.proprietor,
      value: settings.store_proprietor,
      icon: Building2,
      mono: false,
    },
    {
      key: "gstin",
      label: t.fields.gstin,
      value: settings.gstin,
      icon: BadgeCheck,
      mono: true,
    },
    {
      key: "fssai",
      label: t.fields.fssai,
      value: settings.fssai_license,
      icon: Utensils,
      mono: true,
    },
  ];

  const handleCopy = (key: string, label: string, value: string) => {
    if (!value) return;
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    toast.success(`${label}: ${t.copied}`);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-[2rem] border border-teal-200/80 bg-gradient-to-br from-white via-[#F4FAF9] to-emerald-50/50 p-5 shadow-xl shadow-teal-900/[0.05] sm:p-8 lg:p-10">
        {/* Subtle decorative shield halo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-teal-200/35 blur-3xl"
        />

        <div className="relative z-10 flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/80 pb-5">
          <div className="flex items-start gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0B1F23] text-teal-300 shadow-md">
              <ShieldCheck className="h-6 w-6" />
            </span>
            <div>
              <p className="text-[11px] font-bold tracking-wider text-teal-700 uppercase">
                {t.eyebrow}
              </p>
              <h2 className="mt-0.5 text-xl font-extrabold tracking-tight text-[#0B1F23] sm:text-2xl">
                {t.title}
              </h2>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800">
            <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />
            {t.verifiedBadge}
          </span>
        </div>

        <div className="relative z-10 mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const Icon = item.icon;
            const isCopied = copiedKey === item.key;
            return (
              <div
                key={item.key}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-xs backdrop-blur transition hover:border-teal-300 hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-slate-500 uppercase">
                    <Icon className="h-3.5 w-3.5 text-teal-600" />
                    {item.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(item.key, item.label, item.value)}
                    title={t.copy}
                    aria-label={`${t.copy} ${item.label}`}
                    className="rounded-lg p-1 text-slate-400 transition hover:bg-teal-50 hover:text-teal-700"
                  >
                    {isCopied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
                <div
                  className={`mt-2 break-words text-sm font-extrabold text-[#0B1F23] ${
                    item.mono ? "font-mono text-[13px] tracking-tight" : ""
                  }`}
                >
                  {item.value || "—"}
                </div>
              </div>
            );
          })}
        </div>

        <p className="relative z-10 mt-5 text-[11px] leading-relaxed text-slate-500">
          {t.note}
        </p>
      </div>
    </section>
  );
}
