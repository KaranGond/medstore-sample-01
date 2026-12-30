"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShieldCheck, ShoppingBag, X } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import type { StoreSettings } from "@/lib/types";
import { buildCartWhatsAppUrl } from "@/lib/whatsapp";
import { getCartCount, useCartHydrated, useCartStore } from "@/store/useCartStore";
import { useLocale } from "@/store/useLocaleStore";
import { LanguageToggle } from "./LanguageToggle";
import { WhatsAppIcon } from "./WhatsAppIcon";

export function SiteHeader({ settings }: { settings: StoreSettings }) {
  const pathname = usePathname();
  const { locale } = useLocale();
  const t = getDictionary(locale).nav;
  const items = useCartStore((s) => s.items);
  const openCart = useCartStore((s) => s.openCart);
  const hydrated = useCartHydrated();
  const safeItems = hydrated ? items : [];
  const totalItems = getCartCount(safeItems);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: "/", label: t.home },
    { href: "/shop", label: t.medicines },
    { href: "/substitutes", label: locale === "hi" ? "जेनेरिक विकल्प" : "Substitutes" },
    { href: "/stock-register", label: locale === "hi" ? "स्टॉक रजिस्टर" : "Stock Register" },
    { href: "/prescription", label: t.uploadRx },
    { href: "/track", label: t.trackOrder },
  ];

  const waUrl = buildCartWhatsAppUrl(safeItems, settings);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur-lg">
      {settings.announcement_text && (
        <div className="bg-[#0B1F23] px-3 py-1.5 text-center text-[10px] leading-snug font-medium tracking-wide text-teal-100 sm:px-4 sm:text-[11px]">
          {settings.announcement_text}
        </div>
      )}

      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:h-16 sm:gap-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-teal-700 text-white shadow-sm shadow-teal-600/25 sm:h-9 sm:w-9">
            <span className="relative flex h-4 w-4 items-center justify-center">
              <span className="absolute h-4 w-1.5 rounded-full bg-white" />
              <span className="absolute h-1.5 w-4 rounded-full bg-white" />
            </span>
          </span>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-sm font-bold tracking-tight text-slate-900 sm:text-base">
              {settings.store_name}
            </div>
            <div className="hidden text-[10px] font-medium text-teal-700 sm:block">
              {t.subtitle}
            </div>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {navLinks.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap transition ${
                  active
                    ? "bg-teal-50 text-teal-800"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="hidden sm:block">
            <LanguageToggle />
          </div>

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-2 text-xs font-semibold whitespace-nowrap text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 md:inline-flex"
          >
            <WhatsAppIcon className="h-3.5 w-3.5" />
            {totalItems > 0 ? `${t.whatsapp} (${totalItems})` : t.whatsapp}
          </a>

          <Link
            href="/admin"
            title={t.admin}
            className="hidden items-center gap-1 rounded-full border border-slate-200 px-3 py-2 text-xs font-semibold whitespace-nowrap text-slate-600 transition hover:border-teal-300 hover:text-teal-800 xl:inline-flex"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {t.admin}
          </Link>

          <button
            type="button"
            onClick={openCart}
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-800 transition hover:border-teal-300 hover:text-teal-700 sm:h-10 sm:w-10"
            aria-label={`Open cart (${totalItems} items)`}
          >
            <ShoppingBag className="h-4 w-4" />
            {totalItems > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-600 px-1 text-[10px] font-bold text-white shadow-sm">
                {totalItems}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-700 lg:hidden"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
          <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2.5 sm:hidden">
            <span className="text-xs font-semibold text-slate-500">
              Language / भाषा
            </span>
            <LanguageToggle compact />
          </div>
          <div className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-800"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-800"
            >
              {t.admin}
            </Link>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white"
            >
              <WhatsAppIcon className="h-4 w-4" />
              {t.chatWhatsapp}
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
