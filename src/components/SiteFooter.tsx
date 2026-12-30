import React from "react";
import Link from "next/link";
import { Clock, Mail, MapPin, ShieldCheck } from "lucide-react";
import type { StoreSettings } from "@/lib/types";
import { buildGeneralWhatsAppUrl } from "@/lib/whatsapp";
import { WhatsAppIcon } from "./WhatsAppIcon";

export function SiteFooter({ settings }: { settings: StoreSettings }) {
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
            Explore
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/shop" className="transition hover:text-white">
                All Medicines & Care
              </Link>
            </li>
            <li>
              <Link href="/shop?rx=otc" className="transition hover:text-white">
                OTC Wellness Essentials
              </Link>
            </li>
            <li>
              <Link href="/shop?form=device" className="transition hover:text-white">
                Medical Devices
              </Link>
            </li>
            <li>
              <Link href="/prescription" className="transition hover:text-white">
                Upload Prescription
              </Link>
            </li>
            <li>
              <Link href="/track" className="transition hover:text-white">
                Track Order
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold tracking-wider text-teal-300 uppercase">
            Store Info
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
            Compliance & Admin
          </h3>
          <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4 text-xs text-slate-300">
            <div className="flex items-center gap-2 font-semibold text-white">
              <ShieldCheck className="h-4 w-4 text-teal-400" />
              Verified Pharmacy License
            </div>
            <p className="mt-1.5 font-mono text-[11px] text-teal-200">
              {settings.license_number}
            </p>
            <p className="mt-2 leading-relaxed text-slate-400">
              Rx-marked items are dispensed strictly against a valid doctor&apos;s prescription verified by our pharmacist.
            </p>
          </div>
          <Link
            href="/admin"
            className="mt-4 inline-flex text-xs font-semibold text-teal-300 hover:text-white"
          >
            Open Admin Dashboard →
          </Link>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 pt-4 pb-20 text-center text-xs text-slate-500 sm:pb-6">
        © {new Date().getFullYear()} {settings.store_name}. All rights reserved. Information on this site does not replace professional medical advice.
      </div>
    </footer>
  );
}
