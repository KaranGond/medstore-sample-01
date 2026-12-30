"use client";

import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ExternalLink, FileText, RefreshCw, Trash2 } from "lucide-react";
import { formatDateTime, PRESCRIPTION_STATUS_META } from "@/lib/format";
import type { Prescription, PrescriptionStatus, StoreSettings } from "@/lib/types";
import { buildAdminPrescriptionReplyUrl } from "@/lib/whatsapp";
import { Button } from "../ui/button";
import { WhatsAppIcon } from "../WhatsAppIcon";

const STATUSES: PrescriptionStatus[] = ["new", "reviewed", "quoted", "fulfilled"];

export function AdminPrescriptionsClient({
  initialPrescriptions,
  settings: initialSettings,
}: {
  initialPrescriptions: Prescription[];
  settings: StoreSettings;
}) {
  const queryClient = useQueryClient();

  const { data, isFetching, refetch } = useQuery<{
    prescriptions: Prescription[];
    settings: StoreSettings;
  }>({
    queryKey: ["admin", "prescriptions"],
    queryFn: async () => {
      const res = await fetch("/api/admin/prescriptions");
      if (!res.ok) throw new Error("Failed to load prescriptions");
      return res.json();
    },
    initialData: {
      prescriptions: initialPrescriptions,
      settings: initialSettings,
    },
    refetchInterval: 30_000,
  });

  const items = data.prescriptions;
  const settings = data.settings;

  const statusMutation = useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: number;
      status: PrescriptionStatus;
    }) => {
      const res = await fetch(`/api/admin/prescriptions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Update failed");
      return (await res.json()).prescription as Prescription;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<{
        prescriptions: Prescription[];
        settings: StoreSettings;
      }>(["admin", "prescriptions"], (old) =>
        old
          ? {
              ...old,
              prescriptions: old.prescriptions.map((rx) =>
                rx.id === updated.id ? updated : rx
              ),
            }
          : old
      );
      queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      toast.success(
        `${updated.ref_code} marked ${PRESCRIPTION_STATUS_META[updated.status].label}`
      );
    },
    onError: () => toast.error("Could not update status"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/admin/prescriptions/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      return id;
    },
    onSuccess: (id) => {
      queryClient.setQueryData<{
        prescriptions: Prescription[];
        settings: StoreSettings;
      }>(["admin", "prescriptions"], (old) =>
        old
          ? {
              ...old,
              prescriptions: old.prescriptions.filter((item) => item.id !== id),
            }
          : old
      );
      queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      toast.success("Prescription deleted");
    },
    onError: () => toast.error("Could not delete prescription"),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
            Private Rx Queue · Auto-sync 30s
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Uploaded Prescriptions ({items.length})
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

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-14 text-center text-sm text-slate-500">
          No prescription requests yet.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((rx) => {
            const meta = PRESCRIPTION_STATUS_META[rx.status];
            return (
              <div
                key={rx.id}
                className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold text-teal-700">
                        {rx.ref_code}
                      </span>
                      <h2 className="text-base font-bold text-slate-900">
                        {rx.patient_name}
                      </h2>
                      <p className="text-xs text-slate-500">
                        {rx.phone} · {formatDateTime(rx.created_at)}
                      </p>
                    </div>
                    <select
                      value={rx.status}
                      onChange={(e) =>
                        statusMutation.mutate({
                          id: rx.id,
                          status: e.target.value as PrescriptionStatus,
                        })
                      }
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-bold outline-none ${meta.bg} ${meta.text} ${meta.border}`}
                    >
                      {STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {PRESCRIPTION_STATUS_META[st].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {rx.notes && (
                    <p className="mt-3 rounded-2xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                      {rx.notes}
                    </p>
                  )}

                  {rx.has_file && (
                    <a
                      href={`/api/admin/prescriptions/${rx.id}/file`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      View Attached File ({rx.file_name || "Prescription"})
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <Button asChild variant="whatsapp" size="sm">
                    <a
                      href={buildAdminPrescriptionReplyUrl(rx, settings)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <WhatsAppIcon className="h-3.5 w-3.5" />
                      Send Quote on WhatsApp
                    </a>
                  </Button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete prescription ${rx.ref_code}?`)) {
                        deleteMutation.mutate(rx.id);
                      }
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label={`Delete ${rx.ref_code}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
