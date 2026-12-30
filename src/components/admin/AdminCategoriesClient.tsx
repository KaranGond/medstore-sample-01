"use client";

import React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Plus, Trash2 } from "lucide-react";
import type { Category } from "@/lib/types";
import { CategoryIcon } from "../CategoryIcon";
import { Button } from "../ui/button";
import { Input } from "../ui/input";

const catFormSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(60),
  description: z.string().trim().max(240),
  icon: z.string().trim().max(40),
  accent_color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  sort_order: z.number().int().min(0).max(999),
});

type CatFormValues = z.infer<typeof catFormSchema>;

const ICONS = [
  "Thermometer",
  "Sparkles",
  "HeartPulse",
  "Droplets",
  "Wind",
  "Stethoscope",
  "Pill",
  "Activity",
  "ShieldPlus",
];

export function AdminCategoriesClient({
  initialCategories,
}: {
  initialCategories: Category[];
}) {
  const queryClient = useQueryClient();

  const { data: categories } = useQuery<Category[]>({
    queryKey: ["admin", "categories"],
    queryFn: async () => {
      const res = await fetch("/api/admin/categories");
      if (!res.ok) throw new Error("Failed to load categories");
      return (await res.json()).categories;
    },
    initialData: initialCategories,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CatFormValues>({
    resolver: zodResolver(catFormSchema),
    defaultValues: {
      name: "",
      description: "",
      icon: "Pill",
      accent_color: "#0D9488",
      sort_order: 10,
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (cat: Category) => {
      const res = await fetch(`/api/admin/categories/${cat.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Cannot delete category");
      return cat.id;
    },
    onSuccess: (id) => {
      queryClient.setQueryData<Category[]>(["admin", "categories"], (old) =>
        old?.filter((c) => c.id !== id)
      );
      toast.success("Category deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const onCreate = async (values: CatFormValues) => {
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Could not add category");
      return;
    }
    queryClient.setQueryData<Category[]>(["admin", "categories"], (old = []) => [
      ...old,
      { ...data.category, product_count: 0 },
    ]);
    reset({
      name: "",
      description: "",
      icon: "Pill",
      accent_color: "#0D9488",
      sort_order: 10,
    });
    toast.success("Category added");
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
          Catalog Structure
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Departments & Categories
        </h1>
      </div>

      <form
        onSubmit={handleSubmit(onCreate)}
        className="grid gap-3 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs sm:grid-cols-12"
        noValidate
      >
        <div className="sm:col-span-3">
          <Input
            placeholder="Category name (e.g. Baby Care)"
            aria-invalid={Boolean(errors.name)}
            {...register("name")}
          />
          {errors.name && (
            <p className="mt-1 text-[11px] font-medium text-rose-600">
              {errors.name.message}
            </p>
          )}
        </div>
        <div className="sm:col-span-4">
          <Input placeholder="Short description" {...register("description")} />
        </div>
        <select
          {...register("icon")}
          className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-teal-500 sm:col-span-2"
        >
          {ICONS.map((ic) => (
            <option key={ic} value={ic}>
              {ic}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-2 sm:col-span-1">
          <input
            type="color"
            {...register("accent_color")}
            className="h-9 w-12 cursor-pointer rounded-lg border border-slate-200"
          />
          <input
            type="number"
            min="0"
            title="Sort order"
            {...register("sort_order", { valueAsNumber: true })}
            className="h-9 w-14 rounded-xl border border-slate-200 bg-slate-50 px-2 text-xs"
          />
        </div>
        <Button type="submit" disabled={isSubmitting} className="sm:col-span-2">
          <Plus className="h-4 w-4" />
          Add
        </Button>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="flex items-start gap-3.5 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs"
          >
            <span
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white"
              style={{ backgroundColor: cat.accent_color }}
            >
              <CategoryIcon name={cat.icon} className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="truncate text-sm font-bold text-slate-900">
                  {cat.name}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Delete category "${cat.name}"?`)) {
                      deleteMutation.mutate(cat);
                    }
                  }}
                  className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  aria-label={`Delete ${cat.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                {cat.description || "No description"}
              </p>
              <div className="mt-2 flex items-center gap-2 text-[11px] font-medium text-slate-500">
                <span className="font-mono">/{cat.slug}</span>
                <span>·</span>
                <span>{cat.product_count ?? 0} product(s)</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
