"use client";

import React, { useState } from "react";
import { CheckCircle2, MapPin, Truck } from "lucide-react";
import { useLocale } from "@/store/useLocaleStore";

export function PincodeChecker() {
  const { locale } = useLocale();
  const hi = locale === "hi";
  const [pin, setPin] = useState("");
  const [status, setStatus] = useState<null | { ok: boolean; msg: string }>(null);

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = pin.replace(/\D/g, "");
    if (digits.length !== 6) {
      setStatus({
        ok: false,
        msg: hi
          ? "कृपया सही 6 अंकों का पिनकोड दर्ज करें।"
          : "Please enter a valid 6-digit Indian pincode.",
      });
      return;
    }
    const isExpress = digits.startsWith("560") || digits.startsWith("226") || digits.startsWith("201");
    setStatus({
      ok: true,
      msg: isExpress
        ? hi
          ? `पिनकोड ${digits}: आज ही एक्सप्रेस डिलीवरी (2–4 घंटे) व 20 मिनट स्टोर पिकअप उपलब्ध!`
          : `Pincode ${digits}: Same-day express delivery (2–4 hrs) & 20-min store pickup available!`
        : hi
          ? `पिनकोड ${digits}: स्टैंडर्ड डोरस्टेप डिलीवरी (2–4 दिन)। व्हाट्सएप पर तुरंत पुष्टि पाएँ।`
          : `Pincode ${digits}: Standard doorstep shipping (2–4 days). Confirm availability via WhatsApp.`,
    });
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
      <form onSubmit={handleCheck} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
          <MapPin className="h-4 w-4 text-teal-600" />
          {hi ? "डिलीवरी जाँचें:" : "Check Delivery:"}
        </span>
        <input
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
          inputMode="numeric"
          placeholder={hi ? "6 अंकों का पिनकोड" : "Enter 6-digit pincode"}
          className="h-9 min-w-[140px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs outline-none focus:border-teal-500 focus:bg-white"
        />
        <button
          type="submit"
          className="h-9 shrink-0 rounded-xl bg-[#0B1F23] px-4 text-xs font-semibold text-white transition hover:bg-teal-800"
        >
          {hi ? "जाँचें" : "Check"}
        </button>
      </form>
      {status && (
        <p
          className={`mt-2 flex items-center gap-1.5 text-[11px] font-semibold ${
            status.ok ? "text-emerald-700" : "text-rose-600"
          }`}
        >
          {status.ok ? (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <Truck className="h-3.5 w-3.5 shrink-0" />
          )}
          {status.msg}
        </p>
      )}
    </div>
  );
}
