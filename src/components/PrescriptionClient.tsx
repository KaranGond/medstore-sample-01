"use client";

import React, { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { CheckCircle2, FileText, Lock, UploadCloud } from "lucide-react";
import type { StoreSettings } from "@/lib/types";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { WhatsAppIcon } from "./WhatsAppIcon";

const rxSchema = z.object({
  patient_name: z.string().trim().min(2, "Patient name is required"),
  phone: z
    .string()
    .trim()
    .refine(
      (v) => v.replace(/\D/g, "").length >= 8,
      "Enter a valid phone / WhatsApp number"
    ),
  notes: z.string().trim().max(1000),
});

type RxFormValues = z.infer<typeof rxSchema>;

export function PrescriptionClient({ settings }: { settings: StoreSettings }) {
  const [file, setFile] = useState<File | null>(null);
  const [serverError, setServerError] = useState("");
  const [result, setResult] = useState<{
    refCode: string;
    whatsappUrl: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RxFormValues>({
    resolver: zodResolver(rxSchema),
    defaultValues: { patient_name: "", phone: "", notes: "" },
  });

  const onSubmit = async (values: RxFormValues) => {
    setServerError("");
    try {
      const fd = new FormData();
      fd.set("patient_name", values.patient_name);
      fd.set("phone", values.phone);
      fd.set("notes", values.notes);
      if (file) fd.set("file", file);

      const res = await fetch("/api/prescriptions", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Could not submit prescription";
        setServerError(msg);
        toast.error(msg);
        return;
      }
      setResult(data);
      toast.success(`Prescription ${data.refCode} submitted!`);
    } catch {
      const msg = "Network error. Please try again.";
      setServerError(msg);
      toast.error(msg);
    }
  };

  if (result) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="rounded-[2rem] border border-emerald-200 bg-white p-8 text-center shadow-xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
            Prescription Received
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Reference Code:{" "}
            <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-mono font-bold text-slate-900">
              {result.refCode}
            </span>
          </p>
          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            Tap below to open WhatsApp with your reference ID pre-filled for faster quote confirmation from our licensed pharmacist.
          </p>
          <Button asChild variant="whatsapp" size="lg" className="mt-6">
            <a
              href={result.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsAppIcon className="h-5 w-5" />
              Continue on WhatsApp
            </a>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
            Pharmacist Rx Desk
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
            Upload your prescription
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Skip searching for individual strips. Share your doctor&apos;s prescription securely and our pharmacist will prepare an exact quote and confirm delivery on WhatsApp.
          </p>

          <div className="mt-6 space-y-3">
            {[
              {
                icon: Lock,
                title: "Private & Encrypted Storage",
                desc: "Uploaded files are kept outside public web folders and visible only to authenticated store pharmacists.",
              },
              {
                icon: FileText,
                title: "JPG, PNG, WebP, or PDF",
                desc: "Up to 5 MB. Make sure doctor signature & dosage are clearly readable.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-4"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <item.icon className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-xs font-bold text-slate-900">{item.title}</h2>
                  <p className="mt-0.5 text-xs text-slate-500">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-lg shadow-slate-900/[0.04] sm:p-8 lg:col-span-7"
          noValidate
        >
          <div className="space-y-1.5">
            <Label htmlFor="patient_name">Patient Name *</Label>
            <Input
              id="patient_name"
              placeholder="Full name on prescription"
              aria-invalid={Boolean(errors.patient_name)}
              {...register("patient_name")}
            />
            {errors.patient_name && (
              <p className="text-xs font-medium text-rose-600">
                {errors.patient_name.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rx_phone">WhatsApp / Phone Number *</Label>
            <Input
              id="rx_phone"
              type="tel"
              placeholder="e.g. 9876543210"
              aria-invalid={Boolean(errors.phone)}
              {...register("phone")}
            />
            {errors.phone && (
              <p className="text-xs font-medium text-rose-600">
                {errors.phone.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>
              Prescription File (optional — you can also send via WhatsApp)
            </Label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-4 py-7 text-center transition hover:border-teal-400 hover:bg-teal-50/40">
              <UploadCloud className="h-8 w-8 text-teal-600" />
              <span className="mt-2 text-sm font-semibold text-slate-800">
                {file ? file.name : "Click to choose image or PDF"}
              </span>
              <span className="mt-0.5 text-xs text-slate-500">
                {file
                  ? `${(file.size / 1024).toFixed(0)} KB selected`
                  : "PNG, JPG, WebP, or PDF up to 5 MB"}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rx_notes">Notes / Specific Medicines Needed</Label>
            <Textarea
              id="rx_notes"
              rows={3}
              placeholder="Mention duration (e.g. 30 days supply), generic substitute preference, or delivery time…"
              {...register("notes")}
            />
          </div>

          {serverError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {serverError}
            </div>
          )}

          <Button
            type="submit"
            variant="whatsapp"
            size="lg"
            disabled={isSubmitting}
            className="w-full"
          >
            <WhatsAppIcon className="h-5 w-5" />
            {isSubmitting ? "Submitting…" : "Submit & Open WhatsApp"}
          </Button>
          <p className="text-center text-[11px] text-slate-500">
            Directly routed to {settings.store_name} · {settings.whatsapp_display}
          </p>
        </form>
      </div>
    </div>
  );
}
