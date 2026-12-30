"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ClipboardList,
  ExternalLink,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  X,
} from "lucide-react";
import type { AdminUser, StoreSettings } from "@/lib/types";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/products", label: "Inventory", icon: Package },
  { href: "/admin/orders", label: "Orders", icon: ClipboardList },
  { href: "/admin/categories", label: "Categories", icon: FolderKanban },
  { href: "/admin/prescriptions", label: "Prescriptions", icon: FileText },
  { href: "/admin/settings", label: "WhatsApp & Settings", icon: Settings },
];

export function AdminShell({
  admin,
  settings,
  children,
}: {
  admin: AdminUser;
  settings: StoreSettings;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const renderNav = () => (
    <div className="flex h-full flex-col bg-[#0B1F23] text-slate-300">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <Link href="/admin" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500 text-white">
            <span className="relative flex h-4 w-4 items-center justify-center">
              <span className="absolute h-4 w-1.5 rounded-full bg-white" />
              <span className="absolute h-1.5 w-4 rounded-full bg-white" />
            </span>
          </span>
          <div className="leading-tight">
            <div className="text-sm font-bold text-white">
              {settings.store_name}
            </div>
            <div className="text-[10px] font-medium text-teal-300">
              Admin Console
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-teal-600 text-white shadow-sm"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="mb-3 grid grid-cols-2 gap-1.5">
          <Link
            href="/stock-register"
            target="_blank"
            className="rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-center text-[11px] font-semibold text-teal-200 hover:bg-white/10"
          >
            Stock Register
          </Link>
          <Link
            href="/qr-standee"
            target="_blank"
            className="rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-center text-[11px] font-semibold text-teal-200 hover:bg-white/10"
          >
            QR Standee
          </Link>
        </div>
        <div className="mb-3 rounded-xl bg-white/5 px-3 py-2.5">
          <div className="truncate text-xs font-bold text-white">
            {admin.name}
          </div>
          <div className="truncate text-[11px] text-slate-400">
            {admin.email}
          </div>
        </div>
        <div className="flex gap-2">
          <Link
            href="/"
            target="_blank"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-teal-200 hover:bg-white/10"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Store
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-[#F4F8F7]">
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:sticky lg:top-0 lg:block lg:h-dvh">
        {renderNav()}
      </aside>

      {/* Mobile / Tablet Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 h-dvh w-[80vw] max-w-[280px] pb-[env(safe-area-inset-bottom)]">
            {renderNav()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg p-1.5 text-slate-700 hover:bg-slate-100"
            aria-label="Open admin menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="truncate px-2 text-sm font-bold text-slate-900">
            {settings.store_name} Admin
          </span>
          <Link href="/" className="shrink-0 text-xs font-semibold text-teal-700">
            Store
          </Link>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-3.5 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
