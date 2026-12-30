"use client";

import React from "react";
import { Award, FileCheck2, ShieldCheck, Stethoscope } from "lucide-react";
import { useLocale } from "@/store/useLocaleStore";

export function QualityAssuranceStrip() {
  const { locale } = useLocale();
  const hi = locale === "hi";

  const badges = [
    {
      icon: Award,
      title: hi ? "WHO-GMP मानक स्रोत" : "WHO-GMP Standard Sources",
      desc: hi
        ? "मान्यता प्राप्त निर्माण मानकों से प्राप्त दवाइयाँ।"
        : "Generic & branded stock sourced from standard-compliant manufacturers.",
    },
    {
      icon: FileCheck2,
      title: hi ? "बैच व एक्सपायरी जाँच" : "Batch & Expiry Audited",
      desc: hi
        ? "डिस्पैच से पहले हर स्ट्रिप की बैच व एक्सपायरी जांच।"
        : "Every dispatched strip carries verified batch & expiry records.",
    },
    {
      icon: Stethoscope,
      title: hi ? "पंजीकृत फ़ार्मासिस्ट" : "Licensed Pharmacist Desk",
      desc: hi
        ? "हर Rx ऑर्डर की फ़ार्मासिस्ट द्वारा निगरानी।"
        : "Prescription review & dosage counseling on WhatsApp.",
    },
    {
      icon: ShieldCheck,
      title: hi ? "पारदर्शी PTR / PTC / MRP" : "Transparent PTR / PTC / MRP",
      desc: hi
        ? "सार्वजनिक साप्ताहिक स्टॉक रजिस्टर व QR स्टैंडी।"
        : "Public weekly stock register with rate comparison & counter QR.",
    },
  ];

  return (
    <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="grid gap-3 rounded-3xl border border-teal-100 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4 lg:p-5">
        {badges.map((b) => (
          <div key={b.title} className="flex items-start gap-3 p-1.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <b.icon className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-xs font-extrabold text-slate-900">{b.title}</h3>
              <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                {b.desc}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
