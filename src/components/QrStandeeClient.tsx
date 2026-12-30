"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download, FileBadge2, Printer, QrCode, ShieldCheck } from "lucide-react";
import type { StoreSettings } from "@/lib/types";
import { useLocale } from "@/store/useLocaleStore";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";

export function QrStandeeClient({ settings }: { settings: StoreSettings }) {
  const { locale } = useLocale();
  const hi = locale === "hi";
  const [target, setTarget] = useState<"home" | "stock">("stock");
  const [baseUrl, setBaseUrl] = useState(
    settings.pharmacy_subdomain
      ? `https://${settings.pharmacy_subdomain}`
      : "https://medstore-sample-01.vercel.app"
  );
  const [qrDataUrl, setQrDataUrl] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setBaseUrl(window.location.origin);
    }
  }, []);

  const fullUrl =
    target === "stock"
      ? `${baseUrl.replace(/\/+$/, "")}/stock-register`
      : `${baseUrl.replace(/\/+$/, "")}/`;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(fullUrl, {
      errorCorrectionLevel: "H",
      margin: 2,
      width: 512,
      color: {
        dark: "#0B1F23",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [fullUrl]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Controls (hidden when printing) */}
      <div className="print-hide mb-6 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
              {hi ? "बिलिंग काउंटर डिस्प्ले" : "Billing Counter Display"}
            </p>
            <h1 className="text-xl font-extrabold text-slate-900">
              {hi
                ? "प्रिंटेबल काउंटर QR कोड स्टैंडी"
                : "Printable Counter QR Code Standee"}
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            {qrDataUrl && (
              <Button asChild variant="outline" size="sm">
                <a href={qrDataUrl} download={`${settings.store_name}-qr.png`}>
                  <Download className="h-3.5 w-3.5" />
                  {hi ? "PNG डाउनलोड" : "Download PNG"}
                </a>
              </Button>
            )}
            <Button type="button" variant="primary" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              {hi ? "स्टैंडी प्रिंट करें" : "Print Standee"}
            </Button>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-12">
          <div className="space-y-1.5 sm:col-span-7">
            <Label htmlFor="qr_base_url">
              {hi ? "वेबसाइट URL (कस्टम डोमेन या लाइव लिंक)" : "Website URL"}
            </Label>
            <Input
              id="qr_base_url"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              className="font-mono text-xs"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-5">
            <Label>{hi ? "QR कहाँ खुले?" : "QR Destination"}</Label>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setTarget("stock")}
                className={`rounded-lg py-2 transition ${
                  target === "stock"
                    ? "bg-[#0B1F23] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {hi ? "स्टॉक रजिस्टर" : "Stock Register"}
              </button>
              <button
                type="button"
                onClick={() => setTarget("home")}
                className={`rounded-lg py-2 transition ${
                  target === "home"
                    ? "bg-[#0B1F23] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {hi ? "स्टोर होम" : "Storefront"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Printable Counter Standee Card */}
      <div className="mx-auto max-w-lg overflow-hidden rounded-[2rem] border-2 border-[#0B1F23] bg-white shadow-2xl">
        <div className="bg-[#0B1F23] px-6 py-6 text-center text-white">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-[11px] font-bold tracking-wider text-teal-200 uppercase">
            <ShieldCheck className="h-3.5 w-3.5" />
            Official Digital Pharmacy Record
          </div>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
            {settings.store_name}
          </h2>
          <p className="mt-1 text-xs text-teal-100/80">
            {settings.store_address}
          </p>
        </div>

        <div className="flex flex-col items-center px-6 py-8 text-center">
          <div className="rounded-3xl border-4 border-teal-600/20 bg-white p-3 shadow-inner">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR code linking to ${fullUrl}`}
                className="h-56 w-56 sm:h-64 sm:w-64"
              />
            ) : (
              <div className="flex h-56 w-56 items-center justify-center text-slate-400">
                <QrCode className="h-16 w-16 animate-pulse" />
              </div>
            )}
          </div>

          <p className="mt-5 text-sm font-extrabold text-[#0B1F23]">
            Scan to verify Drug Licence, Pharmacist & Weekly Stock
          </p>
          <p className="mt-1 text-xs font-semibold text-teal-800">
            दवा लाइसेंस, पंजीकृत फ़ार्मासिस्ट व साप्ताहिक स्टॉक देखने हेतु स्कैन करें
          </p>

          <p className="mt-3 rounded-full bg-slate-100 px-3.5 py-1.5 font-mono text-[11px] font-bold break-all text-slate-700">
            {fullUrl}
          </p>

          <div className="mt-6 grid w-full gap-2.5 border-t border-slate-200 pt-5 text-left text-[11px] sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="flex items-center gap-1 font-bold text-slate-500 uppercase">
                <FileBadge2 className="h-3.5 w-3.5 text-teal-600" />
                Drug Licence (20/21)
              </div>
              <div className="mt-1 font-mono font-bold text-slate-900">
                {settings.license_number}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="font-bold text-slate-500 uppercase">
                Registered Pharmacist
              </div>
              <div className="mt-1 font-bold text-slate-900">
                {settings.registered_pharmacist}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="font-bold text-slate-500 uppercase">
                Store Proprietor
              </div>
              <div className="mt-1 font-bold text-slate-900">
                {settings.store_proprietor}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="font-bold text-slate-500 uppercase">
                GSTIN / FSSAI
              </div>
              <div className="mt-1 font-mono font-bold text-slate-900">
                {settings.gstin}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
