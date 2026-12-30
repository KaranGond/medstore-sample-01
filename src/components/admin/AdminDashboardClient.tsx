"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  ClipboardList,
  FileText,
  IndianRupee,
  Package,
  RefreshCw,
} from "lucide-react";
import { formatCurrency, formatDate, ORDER_STATUS_META } from "@/lib/format";
import type { DashboardMetrics, StoreSettings } from "@/lib/types";
import { buildAdminOrderReplyUrl } from "@/lib/whatsapp";
import { Button } from "../ui/button";
import { WhatsAppIcon } from "../WhatsAppIcon";

export function AdminDashboardClient({
  metrics: initialMetrics,
  settings: initialSettings,
}: {
  metrics: DashboardMetrics;
  settings: StoreSettings;
}) {
  const { data, isFetching, refetch } = useQuery<{
    metrics: DashboardMetrics;
    settings: StoreSettings;
  }>({
    queryKey: ["admin", "dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/admin/dashboard");
      if (!res.ok) throw new Error("Failed to refresh dashboard");
      return res.json();
    },
    initialData: { metrics: initialMetrics, settings: initialSettings },
    refetchInterval: 30_000,
  });

  const metrics = data.metrics;
  const settings = data.settings;
  const sym = settings.currency_symbol || "₹";
  const maxRev = Math.max(1, ...metrics.revenueByDay.map((d) => d.revenue));

  const kpis = [
    {
      label: "Total Revenue",
      value: formatCurrency(metrics.totalRevenue, sym),
      sub: `${metrics.completedOrders} completed orders`,
      icon: IndianRupee,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Pending Orders",
      value: String(metrics.pendingOrders),
      sub: `${metrics.totalOrders} total orders`,
      icon: ClipboardList,
      tone: "bg-amber-50 text-amber-700",
    },
    {
      label: "Active SKUs",
      value: String(metrics.activeProducts),
      sub: `${metrics.lowStockCount} low stock alert(s)`,
      icon: Package,
      tone: "bg-teal-50 text-teal-700",
    },
    {
      label: "New Prescriptions",
      value: String(metrics.newPrescriptions),
      sub: `${metrics.expiringSoonCount} expiring ≤ 90d`,
      icon: FileText,
      tone: "bg-sky-50 text-sky-700",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-teal-700 uppercase">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Live SQLite Telemetry · Auto-sync 30s
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Pharmacy Overview
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/products">+ Add Medicine</Link>
          </Button>
          <Button asChild variant="whatsapp" size="sm">
            <Link href="/admin/settings">
              <WhatsAppIcon className="h-3.5 w-3.5" />
              WhatsApp: {settings.whatsapp_display}
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                {k.label}
              </span>
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-xl ${k.tone}`}
              >
                <k.icon className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-3 text-2xl font-extrabold text-slate-900">
              {k.value}
            </div>
            <div className="mt-1 text-xs text-slate-500">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Revenue Chart + Status Breakdown */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                7-Day Order Revenue
              </h2>
              <p className="text-xs text-slate-500">
                Computed live from non-cancelled orders in SQLite
              </p>
            </div>
          </div>

          <div className="mt-6 flex h-52 items-end gap-3 sm:gap-5">
            {metrics.revenueByDay.map((d) => {
              const pct = Math.max(4, Math.round((d.revenue / maxRev) * 100));
              return (
                <div
                  key={d.date}
                  className="group flex flex-1 flex-col items-center justify-end gap-2"
                >
                  <span className="text-[10px] font-bold text-slate-600 opacity-0 transition group-hover:opacity-100">
                    {formatCurrency(d.revenue, sym)}
                  </span>
                  <div className="flex h-36 w-full items-end">
                    <div
                      title={`${d.date}: ${formatCurrency(d.revenue, sym)} (${d.orders} order${d.orders === 1 ? "" : "s"})`}
                      className="w-full rounded-t-xl bg-gradient-to-t from-teal-700 to-teal-400 transition-all duration-300 group-hover:from-emerald-700 group-hover:to-emerald-400"
                      style={{
                        height: `${d.revenue === 0 ? 4 : pct}%`,
                        opacity: d.revenue === 0 ? 0.25 : 1,
                      }}
                    />
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500">
                    {d.label}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-4">
          <h2 className="text-base font-bold text-slate-900">Orders by Status</h2>
          <div className="mt-5 space-y-3">
            {metrics.ordersByStatus.map((row) => {
              const meta = ORDER_STATUS_META[row.status];
              const pct =
                metrics.totalOrders > 0
                  ? Math.round((row.count / metrics.totalOrders) * 100)
                  : 0;
              return (
                <div key={row.status}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">
                      {meta.label}
                    </span>
                    <span className="font-mono font-bold text-slate-900">
                      {row.count}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${meta.dot}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Alerts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-amber-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Low Stock Alerts
            </h2>
            <Link
              href="/admin/products"
              className="text-xs font-semibold text-teal-700 hover:underline"
            >
              Manage →
            </Link>
          </div>
          {metrics.lowStockProducts.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">
              All products are comfortably stocked.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {metrics.lowStockProducts.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between py-2.5 text-sm"
                >
                  <div>
                    <div className="font-semibold text-slate-900">{p.name}</div>
                    <div className="font-mono text-[11px] text-slate-500">
                      {p.sku} · Threshold {p.low_stock_threshold}
                    </div>
                  </div>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                    {p.stock} left
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-3xl border border-rose-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <CalendarClock className="h-4 w-4 text-rose-600" />
              Expiring Within 90 Days
            </h2>
            <Link
              href="/admin/products"
              className="text-xs font-semibold text-teal-700 hover:underline"
            >
              Review →
            </Link>
          </div>
          {metrics.expiringProducts.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">
              No batches expiring in the next 90 days.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {metrics.expiringProducts.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between py-2.5 text-sm"
                >
                  <div>
                    <div className="font-semibold text-slate-900">{p.name}</div>
                    <div className="font-mono text-[11px] text-slate-500">
                      Batch {p.batch_no || "—"}
                    </div>
                  </div>
                  <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-800">
                    {formatDate(p.expiry_date)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Recent Orders</h2>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
          >
            All Orders <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-slate-100 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              <tr>
                <th className="py-2.5 pr-4">Order</th>
                <th className="py-2.5 pr-4">Customer</th>
                <th className="py-2.5 pr-4">Type</th>
                <th className="py-2.5 pr-4">Total</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">WhatsApp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {metrics.recentOrders.map((order) => {
                const meta = ORDER_STATUS_META[order.status];
                return (
                  <tr key={order.id} className="hover:bg-slate-50/60">
                    <td className="py-3 pr-4 font-mono text-xs font-bold text-slate-900">
                      {order.order_code}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-slate-900">
                        {order.customer_name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {order.customer_phone}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-xs capitalize text-slate-600">
                      {order.order_type}
                    </td>
                    <td className="py-3 pr-4 font-bold text-slate-900">
                      {formatCurrency(order.total, sym)}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.bg} ${meta.text} ${meta.border}`}
                      >
                        {meta.label}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <a
                        href={buildAdminOrderReplyUrl(order, "confirmed", settings)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-600 hover:text-white"
                      >
                        <WhatsAppIcon className="h-3.5 w-3.5" />
                        Reply
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
