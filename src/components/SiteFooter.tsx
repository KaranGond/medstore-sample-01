"use client";

import React from "react";
import Link from "next/link";
import { Clock, Mail, MapPin, ShieldCheck } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import type { StoreSettings } from "@/lib/types";
import { buildGeneralWhatsAppUrl } from "@/lib/whatsapp";
import { useLocale } from "@/store/useLocaleStore";
import { WhatsAppIcon } from "./WhatsAppIcon";

export function SiteFooter({ settings }: { settings: StoreSettings }) {
  const { locale } = useLocale();
  const t = getDictionary(locale).footer;
  const waUrl = buildGeneralWhatsAppUrl(settings);

  return (
    <footer className="mt-20 border-t border-slate-200/80 bg-[#0B1F23] text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500 text-white">
              <span className="relative flex h-4 w-4 items-center justify-center">
                <span className="absolute h-4 w-1.5 rounded-full bg-white" />
                <span className="absolute h-1.5 w-4 rounded-full bg-white" />
              </span>
            </span>
            <span className="text-lg font-bold tracking-tight text-white">
              {settings.store_name}
            </span>
          </div>
          <p className="text-sm leading-relaxed text-slate-400">
            {settings.store_tagline}
          </p>
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
          >
            <WhatsAppIcon className="h-3.5 w-3.5" />
            WhatsApp {settings.whatsapp_display}
          </a>
        </div>

        <div>
          <h3 className="text-xs font-semibold tracking-wider text-teal-300 uppercase">
            {t.explore}
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/shop" className="transition hover:text-white">
                {t.allMedicines}
              </Link>
            </li>
            <li>
              <Link href="/shop?rx=otc" className="transition hover:text-white">
                {t.otcEssentials}
              </Link>
            </li>
            <li>
              <Link href="/substitutes" className="transition hover:text-white">
                {locale === "hi" ? "जेनेरिक साल्ट तुलना" : "Generic Substitute Finder"}
              </Link>
            </li>
            <li>
              <Link href="/shop?form=device" className="transition hover:text-white">
                {t.devices}
              </Link>
            </li>
            <li>
              <Link href="/prescription" className="transition hover:text-white">
                {t.uploadRx}
              </Link>
            </li>
            <li>
              <Link href="/track" className="transition hover:text-white">
                {t.trackOrder}
              </Link>
            </li>
            <li>
              <Link href="/stock-register" className="transition hover:text-white">
                {locale === "hi" ? "साप्ताहिक स्टॉक रजिस्टर" : "Weekly Stock Register"}
              </Link>
            </li>
            <li>
              <Link href="/qr-standee" className="transition hover:text-white">
                {locale === "hi" ? "काउंटर QR कोड स्टैंडी" : "Counter QR Standee"}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold tracking-wider text-teal-300 uppercase">
            {t.storeInfo}
          </h3>
          <ul className="mt-4 space-y-3 text-sm text-slate-400">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
              <span>{settings.store_address}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
              <span>{settings.store_hours}</span>
            </li>
            {settings.store_email && (
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                <span>{settings.store_email}</span>
              </li>
            )}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold tracking-wider text-teal-300 uppercase">
            {t.compliance}
          </h3>
          <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4 text-xs text-slate-300">
            <div className="flex items-center gap-2 font-semibold text-white">
              <ShieldCheck className="h-4 w-4 text-teal-400" />
              {t.verifiedLicense}
            </div>
            <p className="mt-1.5 font-mono text-[11px] text-teal-200">
              {settings.license_number}
            </p>
            <p className="mt-2 leading-relaxed text-slate-400">
              {t.rxNotice}
            </p>
          </div>
          <Link
            href="/admin"
            className="mt-4 inline-flex text-xs font-semibold text-teal-300 hover:text-white"
          >
            {t.openAdmin}
          </Link>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 pt-4 pb-20 text-center text-xs text-slate-500 sm:pb-6">
        © {new Date().getFullYear()} {settings.store_name}. {t.rights}
      </div>
    </footer>
  );
}
