"use client";

import React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { ExternalLink, Lock, Save } from "lucide-react";
import type { StoreSettings } from "@/lib/types";
import { changePasswordSchema, settingsSchema } from "@/lib/validation";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { WhatsAppIcon } from "../WhatsAppIcon";

type SettingsValues = z.infer<typeof settingsSchema>;
type PasswordValues = z.infer<typeof changePasswordSchema>;

export function AdminSettingsClient({
  initialSettings,
}: {
  initialSettings: StoreSettings;
}) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SettingsValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: initialSettings,
  });

  const pwForm = useForm<PasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "" },
  });

  const previewNumber = watch("whatsapp_number");
  const previewGreeting = watch("whatsapp_greeting");
  const previewStoreName = watch("store_name");

  const previewWaUrl = buildWhatsAppLink(
    previewNumber || "",
    previewGreeting || `Hello ${previewStoreName}!`
  );

  const onSaveSettings = async (values: SettingsValues) => {
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save settings");
        return;
      }
      reset(data.settings);
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      toast.success("Settings saved to SQLite and applied live!");
    } catch {
      toast.error("Network error while saving settings.");
    }
  };

  const onSavePassword = async (values: PasswordValues) => {
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not update password");
        return;
      }
      pwForm.reset({ currentPassword: "", newPassword: "" });
      toast.success("Admin password updated securely.");
    } catch {
      toast.error("Network error while updating password.");
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
          Configuration
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
          WhatsApp (wa.me) & Store Settings
        </h1>
      </div>

      <form
        onSubmit={handleSubmit(onSaveSettings)}
        className="grid gap-6 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:grid-cols-2 sm:p-8"
        noValidate
      >
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
              <WhatsAppIcon className="h-5 w-5 text-emerald-600" />
              Live WhatsApp Checkout Link Preview
            </div>
            <Button asChild variant="whatsapp" size="sm">
              <a
                href={previewWaUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Test wa.me Link <ExternalLink className="h-3 w-3" />
              </a>
            </Button>
          </div>
          <p className="mt-2 truncate font-mono text-xs text-emerald-800">
            {previewWaUrl}
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="wa_num">WhatsApp Number (Country Code + Digits Only) *</Label>
          <Input
            id="wa_num"
            className="font-mono"
            aria-invalid={Boolean(errors.whatsapp_number)}
            placeholder="919876543210"
            {...register("whatsapp_number")}
          />
          {errors.whatsapp_number ? (
            <p className="text-xs font-medium text-rose-600">
              {errors.whatsapp_number.message}
            </p>
          ) : (
            <p className="text-[11px] text-slate-500">
              No spaces, dashes, or + sign. Example India: 919876543210
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="wa_disp">WhatsApp Display Number</Label>
          <Input
            id="wa_disp"
            placeholder="+91 98765 43210"
            {...register("whatsapp_display")}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="s_name">Store Name *</Label>
          <Input
            id="s_name"
            aria-invalid={Boolean(errors.store_name)}
            {...register("store_name")}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="s_lic">Pharmacy License Number</Label>
          <Input id="s_lic" className="font-mono" {...register("license_number")} />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="s_tag">Store Tagline</Label>
          <Input id="s_tag" {...register("store_tagline")} />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="s_greet">Default WhatsApp Greeting Message</Label>
          <Textarea id="s_greet" rows={2} {...register("whatsapp_greeting")} />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="s_addr">Store Address</Label>
          <Input id="s_addr" {...register("store_address")} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="s_email">Store Email</Label>
          <Input
            id="s_email"
            type="email"
            aria-invalid={Boolean(errors.store_email)}
            {...register("store_email")}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="s_hrs">Opening Hours</Label>
          <Input id="s_hrs" {...register("store_hours")} />
        </div>

        <div className="grid grid-cols-3 gap-3 sm:col-span-2">
          <div className="space-y-1.5">
            <Label htmlFor="s_curr">Currency Symbol</Label>
            <Input id="s_curr" {...register("currency_symbol")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s_fee">Delivery Fee</Label>
            <Input
              id="s_fee"
              aria-invalid={Boolean(errors.delivery_fee)}
              {...register("delivery_fee")}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s_free">Free Delivery Above</Label>
            <Input
              id="s_free"
              aria-invalid={Boolean(errors.free_delivery_threshold)}
              {...register("free_delivery_threshold")}
            />
          </div>
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="s_ann">Top Announcement Banner</Label>
          <Input id="s_ann" {...register("announcement_text")} />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:col-span-2">
          <div className="text-sm font-bold text-slate-900">
            Official Pharmacy Dossier & Licensing
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Replace these fictional demo values with your real licensed store details before launch.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="d_sub">Licensed Pharmacy Subdomain</Label>
              <Input
                id="d_sub"
                className="font-mono bg-white"
                {...register("pharmacy_subdomain")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d_pharm">Registered Pharmacist On-Duty</Label>
              <Input
                id="d_pharm"
                className="bg-white"
                {...register("registered_pharmacist")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d_prop">Store Proprietor</Label>
              <Input
                id="d_prop"
                className="bg-white"
                {...register("store_proprietor")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d_gst">GSTIN (TAX ID)</Label>
              <Input
                id="d_gst"
                className="font-mono bg-white"
                {...register("gstin")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d_fssai">FSSAI License</Label>
              <Input
                id="d_fssai"
                className="font-mono bg-white"
                {...register("fssai_license")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d_val">Drug Licence Validity</Label>
              <Input
                id="d_val"
                className="bg-white"
                placeholder="Valid till 31 Dec 2029"
                {...register("license_validity")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d_cat">Pharmacy Category</Label>
              <select
                id="d_cat"
                {...register("pharmacy_category")}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-teal-500"
              >
                <option value="Retail Pharmacy">Retail Pharmacy</option>
                <option value="Hospital-Attached Pharmacy">
                  Hospital-Attached Pharmacy
                </option>
              </select>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="d_photo">
                Pharmacist Photo URL (optional, display with consent)
              </Label>
              <Input
                id="d_photo"
                type="url"
                placeholder="https://example.com/pharmacist.jpg"
                className="bg-white"
                {...register("pharmacist_photo_url")}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 sm:col-span-2">
              <div className="text-xs text-emerald-900">
                <strong>Weekly Stock Audit Timestamp:</strong>{" "}
                <span className="font-mono">
                  {watch("stock_last_audited_at") || "Auto (latest product update)"}
                </span>
              </div>
              <Button
                type="button"
                variant="whatsapp"
                size="sm"
                onClick={() => {
                  const now = new Date().toISOString();
                  pwForm.clearErrors();
                  const next = { ...watch(), stock_last_audited_at: now };
                  reset(next);
                  toast.info(
                    "Audit timestamp set to now — click Save Store Settings to publish."
                  );
                }}
              >
                Mark Audited Today
              </Button>
            </div>
          </div>
        </div>

        <div className="flex justify-end sm:col-span-2">
          <Button type="submit" size="lg" disabled={isSubmitting}>
            <Save className="h-4 w-4" />
            {isSubmitting ? "Saving…" : "Save Store Settings"}
          </Button>
        </div>
      </form>

      {/* Password Change */}
      <form
        onSubmit={pwForm.handleSubmit(onSavePassword)}
        className="grid gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:grid-cols-3 sm:items-start sm:p-8"
        noValidate
      >
        <div className="sm:col-span-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Lock className="h-4 w-4 text-teal-700" />
            Change Admin Password
          </h2>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pw_cur">Current Password</Label>
          <Input
            id="pw_cur"
            type="password"
            aria-invalid={Boolean(pwForm.formState.errors.currentPassword)}
            {...pwForm.register("currentPassword")}
          />
          {pwForm.formState.errors.currentPassword && (
            <p className="text-xs font-medium text-rose-600">
              {pwForm.formState.errors.currentPassword.message}
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pw_new">New Password (min 8 chars)</Label>
          <Input
            id="pw_new"
            type="password"
            aria-invalid={Boolean(pwForm.formState.errors.newPassword)}
            {...pwForm.register("newPassword")}
          />
          {pwForm.formState.errors.newPassword && (
            <p className="text-xs font-medium text-rose-600">
              {pwForm.formState.errors.newPassword.message}
            </p>
          )}
        </div>
        <div className="sm:pt-5">
          <Button
            type="submit"
            variant="primary"
            disabled={pwForm.formState.isSubmitting}
            className="w-full"
          >
            {pwForm.formState.isSubmitting ? "Updating…" : "Update Password"}
          </Button>
        </div>
      </form>
    </div>
  );
}
