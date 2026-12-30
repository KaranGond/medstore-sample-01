"use client";

import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Eye, RefreshCw, Search, Trash2 } from "lucide-react";
import { formatCurrency, formatDateTime, ORDER_STATUS_META } from "@/lib/format";
import type { Order, OrderStatus, StoreSettings } from "@/lib/types";
import {
  type AdminReplyTemplate,
  buildAdminOrderReplyUrl,
} from "@/lib/whatsapp";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { WhatsAppIcon } from "../WhatsAppIcon";

const STATUS_OPTIONS: OrderStatus[] = [
  "pending",
  "confirmed",
  "packed",
  "out_for_delivery",
  "completed",
  "cancelled",
];

const WA_TEMPLATES: { id: AdminReplyTemplate; label: string }[] = [
  { id: "confirmed", label: "Notify Confirmed" },
  { id: "packed", label: "Notify Packed" },
  { id: "out_for_delivery", label: "Out for Delivery" },
  { id: "completed", label: "Thank You / Done" },
  { id: "rx_request", label: "Request Rx Photo" },
  { id: "cancelled", label: "Notify Cancelled" },
];

export function AdminOrdersClient({
  initialOrders,
  settings: initialSettings,
}: {
  initialOrders: Order[];
  settings: StoreSettings;
}) {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<"all" | OrderStatus>("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [notesDraft, setNotesDraft] = useState("");

  const { data, isFetching, refetch } = useQuery<{
    orders: Order[];
    settings: StoreSettings;
  }>({
    queryKey: ["admin", "orders"],
    queryFn: async () => {
      const res = await fetch("/api/admin/orders");
      if (!res.ok) throw new Error("Failed to load orders");
      return res.json();
    },
    initialData: { orders: initialOrders, settings: initialSettings },
    refetchInterval: 20_000,
  });

  const orders = data.orders;
  const settings = data.settings;
  const sym = settings.currency_symbol || "₹";
  const selected = orders.find((o) => o.id === selectedId) ?? null;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (!q) return true;
      return `${o.order_code} ${o.customer_name} ${o.customer_phone}`
        .toLowerCase()
        .includes(q);
    });
  }, [orders, statusFilter, search]);

  const updateMutation = useMutation({
    mutationFn: async ({
      orderId,
      payload,
    }: {
      orderId: number;
      payload: { status?: OrderStatus; admin_notes?: string };
    }) => {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Failed to update order");
      return (await res.json()).order as Order;
    },
    onMutate: async ({ orderId, payload }) => {
      await queryClient.cancelQueries({ queryKey: ["admin", "orders"] });
      const prev = queryClient.getQueryData<{
        orders: Order[];
        settings: StoreSettings;
      }>(["admin", "orders"]);
      if (prev && payload.status) {
        queryClient.setQueryData(["admin", "orders"], {
          ...prev,
          orders: prev.orders.map((o) =>
            o.id === orderId ? { ...o, status: payload.status! } : o
          ),
        });
      }
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(["admin", "orders"], ctx.prev);
      toast.error("Failed to update order — reverted");
    },
    onSuccess: (updated, vars) => {
      queryClient.setQueryData<{ orders: Order[]; settings: StoreSettings }>(
        ["admin", "orders"],
        (old) =>
          old
            ? {
                ...old,
                orders: old.orders.map((o) => (o.id === updated.id ? updated : o)),
              }
            : old
      );
      queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      toast.success(
        vars.payload.status
          ? `${updated.order_code} marked ${ORDER_STATUS_META[updated.status].label}`
          : "Order note saved"
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (orderId: number) => {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      return orderId;
    },
    onSuccess: (orderId) => {
      queryClient.setQueryData<{ orders: Order[]; settings: StoreSettings }>(
        ["admin", "orders"],
        (old) =>
          old ? { ...old, orders: old.orders.filter((o) => o.id !== orderId) } : old
      );
      setSelectedId(null);
      queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      toast.success("Order deleted");
    },
    onError: () => toast.error("Could not delete order"),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
            Order Fulfillment · Auto-refresh 20s
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Orders & WhatsApp Dispatch ({orders.length})
          </h1>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
          Sync Now
        </Button>
      </div>

      {/* Status Tabs */}
      <div className="no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
        <button
          type="button"
          onClick={() => setStatusFilter("all")}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
            statusFilter === "all"
              ? "bg-[#0B1F23] text-white"
              : "border border-slate-200 bg-white text-slate-700"
          }`}
        >
          All ({orders.length})
        </button>
        {STATUS_OPTIONS.map((st) => {
          const count = orders.filter((o) => o.status === st).length;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                statusFilter === st
                  ? "bg-teal-600 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-teal-300"
              }`}
            >
              {ORDER_STATUS_META[st].label} ({count})
            </button>
          );
        })}
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search order code, customer name, or phone…"
          className="rounded-full bg-white pl-10"
        />
      </div>

      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Order Code</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((o) => {
                const meta = ORDER_STATUS_META[o.status];
                return (
                  <tr key={o.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-slate-900">
                      {o.order_code}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">
                        {o.customer_name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {o.customer_phone}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {o.items?.reduce((s, i) => s + i.quantity, 0) ?? 0} item(s)
                      {o.items?.some((i) => i.requires_rx) && (
                        <span className="ml-1.5 rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                          Rx
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      {formatCurrency(o.total, sym)}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={o.status}
                        onChange={(e) =>
                          updateMutation.mutate({
                            orderId: o.id,
                            payload: { status: e.target.value as OrderStatus },
                          })
                        }
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-bold outline-none ${meta.bg} ${meta.text} ${meta.border}`}
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {ORDER_STATUS_META[st].label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatDateTime(o.created_at)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <a
                          href={buildAdminOrderReplyUrl(
                            o,
                            o.status === "packed"
                              ? "packed"
                              : o.status === "out_for_delivery"
                                ? "out_for_delivery"
                                : o.status === "completed"
                                  ? "completed"
                                  : "confirmed",
                            settings
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-600 hover:text-white"
                          title="Send WhatsApp update"
                        >
                          <WhatsAppIcon className="h-3.5 w-3.5" />
                          WA
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(o.id);
                            setNotesDraft(o.admin_notes || "");
                          }}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-teal-50 hover:text-teal-700"
                          aria-label="Inspect order"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(`Permanently delete order ${o.order_code}?`)
                            ) {
                              deleteMutation.mutate(o.id);
                            }
                          }}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          aria-label="Delete order"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Radix Dialog Inspector */}
      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelectedId(null)}
      >
        <DialogContent>
          {selected && (
            <>
              <DialogHeader>
                <span className="font-mono text-xs font-bold text-teal-700">
                  {selected.order_code}
                </span>
                <DialogTitle>{selected.customer_name}</DialogTitle>
                <DialogDescription>
                  {selected.customer_phone} · {selected.order_type.toUpperCase()} ·{" "}
                  {selected.payment_method.replace(/_/g, " ").toUpperCase()}
                </DialogDescription>
              </DialogHeader>

              {selected.delivery_address && (
                <div className="mt-4 rounded-2xl bg-slate-50 p-3.5 text-xs text-slate-700">
                  <strong className="text-slate-900">Delivery Address:</strong>{" "}
                  {[selected.delivery_address, selected.city, selected.pincode]
                    .filter(Boolean)
                    .join(", ")}
                </div>
              )}

              {selected.prescription_note && (
                <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                  <strong>Customer Note:</strong> {selected.prescription_note}
                </div>
              )}

              <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">
                {selected.items?.map((it) => (
                  <div key={it.id} className="flex justify-between">
                    <span className="text-slate-700">
                      {it.product_name} × {it.quantity}
                      {it.requires_rx && (
                        <span className="ml-1.5 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                          Rx
                        </span>
                      )}
                    </span>
                    <span className="font-semibold text-slate-900">
                      {formatCurrency(it.line_total, sym)}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between border-t border-slate-200 pt-2 font-extrabold text-slate-900">
                  <span>
                    Total (incl. delivery {formatCurrency(selected.delivery_fee, sym)})
                  </span>
                  <span>{formatCurrency(selected.total, sym)}</span>
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                  <WhatsAppIcon className="h-4 w-4 text-emerald-600" />
                  Quick WhatsApp (wa.me) Replies to Customer
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {WA_TEMPLATES.map((tpl) => (
                    <a
                      key={tpl.id}
                      href={buildAdminOrderReplyUrl(selected, tpl.id, settings)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-600 hover:text-white"
                    >
                      <WhatsAppIcon className="h-3 w-3" />
                      {tpl.label}
                    </a>
                  ))}
                </div>
              </div>

              <div className="mt-5 space-y-2">
                <Label htmlFor="admin_order_note">Internal Admin Notes</Label>
                <Textarea
                  id="admin_order_note"
                  rows={2}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="Batch details, delivery rider info, Rx verification log…"
                />
                <div className="flex justify-end">
                  <Button
                    type="button"
                    size="sm"
                    disabled={updateMutation.isPending}
                    onClick={() =>
                      updateMutation.mutate({
                        orderId: selected.id,
                        payload: { admin_notes: notesDraft },
                      })
                    }
                  >
                    {updateMutation.isPending ? "Saving…" : "Save Note"}
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
