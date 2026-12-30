"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { ArrowLeft, Lock, ShieldCheck } from "lucide-react";
import { loginSchema } from "@/lib/validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type LoginValues = z.infer<typeof loginSchema>;

export default function AdminLoginPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "admin@medaura.in", password: "" },
  });

  const onSubmit = async (values: LoginValues) => {
    setServerError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error || "Invalid credentials");
        return;
      }
      toast.success(`Welcome back, ${data.user.name}`);
      router.push("/admin");
      router.refresh();
    } catch {
      setServerError("Network error. Please try again.");
    }
  };

  return (
    <div className="clinical-grid flex min-h-screen items-center justify-center bg-[#F4FAF9] px-4 py-12">
      <div className="w-full max-w-md rounded-[2rem] border border-slate-200/80 bg-white p-8 shadow-2xl shadow-teal-900/[0.06]">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-teal-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Storefront
        </Link>

        <div className="mt-6 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0B1F23] text-teal-300">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">
              Pharmacy Admin Panel
            </h1>
            <p className="text-xs text-slate-500">
              SQLite inventory, orders & WhatsApp desk
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="admin_email">Admin Email</Label>
            <Input
              id="admin_email"
              type="email"
              aria-invalid={Boolean(errors.email)}
              {...register("email")}
            />
            {errors.email && (
              <p className="text-xs font-medium text-rose-600">
                {errors.email.message}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="admin_password">Password</Label>
            <Input
              id="admin_password"
              type="password"
              placeholder="Enter admin password"
              aria-invalid={Boolean(errors.password)}
              {...register("password")}
            />
            {errors.password && (
              <p className="text-xs font-medium text-rose-600">
                {errors.password.message}
              </p>
            )}
          </div>

          {serverError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {serverError}
            </div>
          )}

          <Button type="submit" size="lg" disabled={isSubmitting} className="w-full">
            <Lock className="h-4 w-4" />
            {isSubmitting ? "Signing in…" : "Sign in to Admin"}
          </Button>
        </form>

        <div className="mt-6 rounded-2xl border border-teal-100 bg-teal-50/70 p-3.5 text-xs text-teal-900">
          <div className="font-bold">Local starter credentials</div>
          <div className="mt-1 font-mono text-[11px]">
            Email: admin@medaura.in
            <br />
            Password: MedAura@2026
          </div>
          <p className="mt-1.5 text-[11px] text-teal-800/80">
            Update this password inside Admin → Settings before deploying.
          </p>
        </div>
      </div>
    </div>
  );
}
