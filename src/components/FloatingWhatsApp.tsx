"use client";

import React from "react";
import { getDictionary } from "@/lib/i18n";
import type { StoreSettings } from "@/lib/types";
import { buildCartWhatsAppUrl } from "@/lib/whatsapp";
import {
  getCartCount,
  useCartHydrated,
  useCartStore,
} from "@/store/useCartStore";
import { useLocale } from "@/store/useLocaleStore";
import { WhatsAppIcon } from "./WhatsAppIcon";

export function FloatingWhatsApp({ settings }: { settings: StoreSettings }) {
  const { locale } = useLocale();
  const t = getDictionary(locale).floating;
  const items = useCartStore((s) => s.items);
  const hydrated = useCartHydrated();
  const safeItems = hydrated ? items : [];
  const count = getCartCount(safeItems);
  const url = buildCartWhatsAppUrl(safeItems, settings);

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={count > 0 ? `${t.orderCart} (${count})` : t.askPharmacist}
      className="fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-3.5 py-3 text-xs font-semibold text-white shadow-xl shadow-emerald-900/25 ring-4 ring-emerald-500/20 transition hover:scale-105 hover:bg-emerald-500 sm:px-4 sm:text-sm"
    >
      <WhatsAppIcon className="h-5 w-5" />
      <span className="hidden sm:inline">
        {count > 0 ? `${t.orderCart} (${count})` : t.askPharmacist}
      </span>
      {count > 0 && <span className="sm:hidden">({count})</span>}
    </a>
  );
}
