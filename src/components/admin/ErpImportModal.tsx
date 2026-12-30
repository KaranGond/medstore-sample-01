"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileJson,
  FileSpreadsheet,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import {
  ERP_JSON_TEMPLATE,
  MARG_ERP_CSV_TEMPLATE,
  parseErpText,
} from "@/lib/erp-import";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";

function downloadText(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ErpImportModal({
  open,
  onOpenChange,
  onImported,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImported: () => void;
}) {
  const [rawText, setRawText] = useState("");
  const [mode, setMode] = useState<"upsert" | "skip">("upsert");
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{
    inserted: number;
    updated: number;
    skipped: number;
    categoriesCreated: number;
    errors: string[];
  } | null>(null);

  const preview = useMemo(() => {
    if (!rawText.trim()) return null;
    return parseErpText(rawText);
  }, [rawText]);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      toast.error("File must be 4 MB or smaller");
      return;
    }
    const text = await file.text();
    setRawText(text);
    setResult(null);
    toast.info(`Loaded ${file.name}`);
    e.target.value = "";
  };

  const handleImport = async () => {
    if (!rawText.trim()) return;
    setImporting(true);
    setResult(null);
    try {
      const res = await fetch("/api/admin/products/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ raw: rawText, mode }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Import failed");
        return;
      }
      setResult(data);
      toast.success(
        `Imported: ${data.inserted} added, ${data.updated} updated, ${data.skipped} skipped`
      );
      onImported();
    } catch {
      toast.error("Network error during bulk import");
    } finally {
      setImporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>
            Bulk Import Medicines (CSV / JSON · Marg ERP 9+ & AI+)
          </DialogTitle>
          <DialogDescription>
            Auto-maps Marg ERP 9+ &amp; Marg ERP AI+ headers (
            <span className="font-mono">ITEM CODE</span>,{" "}
            <span className="font-mono">ITEM NAME</span>,{" "}
            <span className="font-mono">COMPANY</span>,{" "}
            <span className="font-mono">SALT</span>,{" "}
            <span className="font-mono">BATCH</span>,{" "}
            <span className="font-mono">EXP DATE</span>,{" "}
            <span className="font-mono">MRP</span>,{" "}
            <span className="font-mono">P.RATE</span>,{" "}
            <span className="font-mono">SALE RATE</span>,{" "}
            <span className="font-mono">CL QTY</span>,{" "}
            <span className="font-mono">SCHEDULE</span>) as well as standard CSV/JSON.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 space-y-4">
          {/* Templates & File Upload */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                downloadText(
                  "\uFEFF" + MARG_ERP_CSV_TEMPLATE,
                  "marg-erp-9-template.csv",
                  "text/csv;charset=utf-8;"
                )
              }
            >
              <Download className="h-3.5 w-3.5" />
              Marg ERP CSV Template
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                downloadText(
                  ERP_JSON_TEMPLATE,
                  "marg-erp-template.json",
                  "application/json"
                )
              }
            >
              <FileJson className="h-3.5 w-3.5" />
              JSON Template
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setRawText(MARG_ERP_CSV_TEMPLATE);
                setResult(null);
              }}
            >
              Load Sample Rows
            </Button>
          </div>

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center transition hover:border-teal-400 hover:bg-teal-50/40">
            <UploadCloud className="h-7 w-7 text-teal-600" />
            <span className="mt-1.5 text-sm font-bold text-slate-800">
              Upload `.csv` or `.json` file from Marg ERP 9+ / AI+
            </span>
            <span className="mt-0.5 text-xs text-slate-500">
              Up to 1,000 rows per batch · Dates like `08/27`, `Aug-2027`, `15/08/2027`, or `YYYY-MM-DD` supported
            </span>
            <input
              type="file"
              accept=".csv,.json,text/csv,application/json"
              className="hidden"
              onChange={handleFile}
            />
          </label>

          <div className="space-y-1.5">
            <Label htmlFor="erp_raw_input">Or paste CSV / JSON directly</Label>
            <Textarea
              id="erp_raw_input"
              rows={5}
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                setResult(null);
              }}
              placeholder="ITEM CODE,ITEM NAME,COMPANY,SALT,PACKING,BATCH,EXP DATE,MRP,P.RATE,SALE RATE,CL QTY,SCHEDULE"
              className="font-mono text-xs"
            />
          </div>

          {/* Duplicate Mode */}
          <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
            <span className="font-bold text-slate-700">If SKU already exists:</span>
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-slate-700">
              <input
                type="radio"
                checked={mode === "upsert"}
                onChange={() => setMode("upsert")}
                className="accent-teal-600"
              />
              Update price, stock, PTR &amp; batch (Upsert)
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-slate-700">
              <input
                type="radio"
                checked={mode === "skip"}
                onChange={() => setMode("skip")}
                className="accent-teal-600"
              />
              Skip duplicate SKUs
            </label>
          </div>

          {/* Live Preview */}
          {preview && (
            <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                  <FileSpreadsheet className="h-4 w-4 text-teal-600" />
                  Detected {preview.detectedFormat.toUpperCase()} ·{" "}
                  {preview.rows.length} valid medicine(s) ready
                </span>
                {preview.errors.length > 0 && (
                  <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {preview.errors.length} row issue(s)
                  </span>
                )}
              </div>

              {preview.rows.length > 0 && (
                <div className="max-h-52 overflow-auto rounded-xl border border-slate-100">
                  <table className="w-full min-w-[680px] text-left text-[11px]">
                    <thead className="sticky top-0 bg-slate-50 text-[10px] font-bold text-slate-500 uppercase">
                      <tr>
                        <th className="px-2.5 py-2">SKU</th>
                        <th className="px-2.5 py-2">Medicine</th>
                        <th className="px-2.5 py-2">Brand / Group</th>
                        <th className="px-2.5 py-2">Batch / Exp</th>
                        <th className="px-2.5 py-2 text-right">PTR / Sale / MRP</th>
                        <th className="px-2.5 py-2 text-right">Qty</th>
                        <th className="px-2.5 py-2 text-center">Rx</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {preview.rows.slice(0, 15).map((r) => (
                        <tr key={`${r.sku}-${r.rowNumber}`}>
                          <td className="px-2.5 py-1.5 font-mono font-semibold text-slate-700">
                            {r.sku}
                          </td>
                          <td className="px-2.5 py-1.5 font-semibold text-slate-900">
                            {r.name}
                            {r.warnings.length > 0 && (
                              <div className="text-[10px] font-normal text-amber-600">
                                {r.warnings.join(" · ")}
                              </div>
                            )}
                          </td>
                          <td className="px-2.5 py-1.5 text-slate-600">
                            {r.brand} · {r.category}
                          </td>
                          <td className="px-2.5 py-1.5 font-mono text-slate-500">
                            {r.batch_no || "—"} / {r.expiry_date || "—"}
                          </td>
                          <td className="px-2.5 py-1.5 text-right font-mono text-slate-700">
                            {r.ptr} / <strong>{r.price}</strong> / {r.mrp}
                          </td>
                          <td className="px-2.5 py-1.5 text-right font-bold text-slate-900">
                            {r.stock}
                          </td>
                          <td className="px-2.5 py-1.5 text-center">
                            {r.requires_rx ? "Rx" : "OTC"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {preview.errors.length > 0 && (
                <ul className="max-h-24 overflow-y-auto rounded-xl bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                  {preview.errors.slice(0, 8).map((err, i) => (
                    <li key={i}>• {err}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {result && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <div>
                <strong>Import complete:</strong> {result.inserted} added,{" "}
                {result.updated} updated, {result.skipped} skipped,{" "}
                {result.categoriesCreated} new category(s) created.
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Close
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={importing || !preview || preview.rows.length === 0}
              onClick={handleImport}
            >
              {importing
                ? "Importing…"
                : `Import ${preview?.rows.length ?? 0} Medicine(s)`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
