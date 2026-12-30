"use client";

import React from "react";
import { Languages } from "lucide-react";
import { useLocale } from "@/store/useLocaleStore";

export function LanguageToggle({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale } = useLocale();

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className="inline-flex shrink-0 items-center rounded-full border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold"
    >
      {!compact && (
        <Languages className="mr-1 ml-2 hidden h-3.5 w-3.5 text-slate-400 xl:block" />
      )}
      <button
        type="button"
        onClick={() => setLocale("en")}
        className={`rounded-full px-2.5 py-1 transition ${
          locale === "en"
            ? "bg-[#0B1F23] text-white shadow-xs"
            : "text-slate-600 hover:text-slate-900"
        }`}
        aria-pressed={locale === "en"}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLocale("hi")}
        className={`rounded-full px-2.5 py-1 transition ${
          locale === "hi"
            ? "bg-teal-600 text-white shadow-xs"
            : "text-slate-600 hover:text-slate-900"
        }`}
        aria-pressed={locale === "hi"}
      >
        हिन्दी
      </button>
    </div>
  );
}
