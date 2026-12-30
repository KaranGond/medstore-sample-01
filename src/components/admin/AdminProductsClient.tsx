"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import {
  AlertTriangle,
  Download,
  Edit3,
  ImagePlus,
  Minus,
  Plus,
  Search,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import {
  formatCurrency,
  formatDate,
  getExpiryStatus,
  PRODUCT_FORMS,
} from "@/lib/format";
import type { Category, Product, ProductForm, StoreSettings } from "@/lib/types";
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
import { ErpImportModal } from "./ErpImportModal";

const ProductModelViewer = dynamic(
  () =>
    import("../three/ProductModelViewer").then((m) => m.ProductModelViewer),
  { ssr: false }
);

const productFormSchema = z.object({
  sku: z.string().trim().min(2, "SKU is required").max(40),
  name: z.string().trim().min(2, "Product name is required").max(120),
  brand: z.string().trim().min(1, "Brand is required").max(80),
  category_id: z.number().int().positive("Select a category"),
  price: z.number().positive("Price must be > 0").max(1000000),
  mrp: z.number().min(0).max(1000000),
  ptr: z.number().min(0).max(1000000),
  stock: z.number().int().min(0, "Stock cannot be negative").max(1000000),
  low_stock_threshold: z.number().int().min(0).max(10000),
  dosage: z.string().trim().max(60),
  pack_size: z.string().trim().max(60),
  form: z.enum(["capsule", "bottle", "box", "dropper", "tube", "device"]),
  accent_color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Valid hex color required"),
  requires_rx: z.boolean(),
  active_ingredient: z.string().trim().max(160),
  expiry_date: z.string().trim().max(20),
  batch_no: z.string().trim().max(40),
  short_description: z.string().trim().max(220),
  description: z.string().trim().max(3000),
  usage_instructions: z.string().trim().max(1000),
  side_effects: z.string().trim().max(1000),
  image_url: z.string().trim().max(500),
  is_featured: z.boolean(),
  is_active: z.boolean(),
});

type ProductFormValues = z.infer<typeof productFormSchema>;

const ACCENT_PRESETS = [
  "#0D9488",
  "#0284C7",
  "#4F46E5",
  "#D97706",
  "#E11D48",
  "#0F766E",
];

function makeDefaults(defaultCategoryId: number): ProductFormValues {
  return {
    sku: `MED-${Math.floor(200 + Math.random() * 799)}`,
    name: "",
    brand: "MedAura Labs",
    category_id: defaultCategoryId,
    price: 99,
    mrp: 120,
    ptr: 72,
    stock: 20,
    low_stock_threshold: 10,
    dosage: "",
    pack_size: "",
    form: "capsule",
    accent_color: "#0D9488",
    requires_rx: false,
    active_ingredient: "",
    expiry_date: "2028-06-30",
    batch_no: "",
    short_description: "",
    description: "",
    usage_instructions: "",
    side_effects: "",
    image_url: "",
    is_featured: false,
    is_active: true,
  };
}

export function AdminProductsClient({
  initialProducts,
  categories,
  settings,
}: {
  initialProducts: Product[];
  categories: Category[];
  settings: StoreSettings;
}) {
  const queryClient = useQueryClient();
  const sym = settings.currency_symbol || "₹";
  const [search, setSearch] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [serverError, setServerError] = useState("");

  const { data: products } = useQuery<Product[]>({
    queryKey: ["admin", "products"],
    queryFn: async () => {
      const res = await fetch("/api/admin/products");
      if (!res.ok) throw new Error("Failed to load inventory");
      const json = await res.json();
      return json.products;
    },
    initialData: initialProducts,
  });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: makeDefaults(categories[0]?.id || 1),
  });

  const previewName = watch("name");
  const previewBrand = watch("brand");
  const previewDosage = watch("dosage");
  const previewPackSize = watch("pack_size");
  const previewSku = watch("sku");
  const previewForm = watch("form");
  const previewAccent = watch("accent_color");
  const previewRx = watch("requires_rx");
  const previewImg = watch("image_url");

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.set("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Image upload failed");
        return;
      }
      setValue("image_url", data.url, { shouldValidate: true });
      toast.success("Product image uploaded!");
    } catch {
      toast.error("Network error while uploading image");
    } finally {
      setUploadingImg(false);
      e.target.value = "";
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (lowStockOnly && p.stock > p.low_stock_threshold) return false;
      if (!q) return true;
      return `${p.name} ${p.brand} ${p.sku} ${p.category_name ?? ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [products, search, lowStockOnly]);

  // Optimistic stock mutation with rollback
  const stockMutation = useMutation({
    mutationFn: async ({ id, nextStock }: { id: number; nextStock: number }) => {
      const res = await fetch(`/api/admin/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stock: nextStock }),
      });
      if (!res.ok) throw new Error("Failed to update stock");
      return (await res.json()).product as Product;
    },
    onMutate: async ({ id, nextStock }) => {
      await queryClient.cancelQueries({ queryKey: ["admin", "products"] });
      const previous = queryClient.getQueryData<Product[]>(["admin", "products"]);
      queryClient.setQueryData<Product[]>(["admin", "products"], (old) =>
        old?.map((item) => (item.id === id ? { ...item, stock: nextStock } : item))
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(["admin", "products"], ctx.previous);
      }
      toast.error("Could not update stock — reverted");
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<Product[]>(["admin", "products"], (old) =>
        old?.map((item) => (item.id === updated.id ? updated : item))
      );
      queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete product");
      return id;
    },
    onSuccess: (id) => {
      queryClient.setQueryData<Product[]>(["admin", "products"], (old) =>
        old?.filter((item) => item.id !== id)
      );
      queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      toast.success("Product deleted from inventory");
    },
    onError: () => toast.error("Could not delete product"),
  });

  const openCreate = () => {
    setEditingId(null);
    setServerError("");
    reset(makeDefaults(categories[0]?.id || 1));
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setServerError("");
    reset({
      sku: p.sku,
      name: p.name,
      brand: p.brand,
      category_id: p.category_id,
      price: p.price,
      mrp: p.mrp,
      ptr: p.ptr ?? 0,
      stock: p.stock,
      low_stock_threshold: p.low_stock_threshold,
      dosage: p.dosage,
      pack_size: p.pack_size,
      form: p.form,
      accent_color: p.accent_color,
      requires_rx: p.requires_rx,
      active_ingredient: p.active_ingredient,
      expiry_date: p.expiry_date,
      batch_no: p.batch_no,
      short_description: p.short_description,
      description: p.description,
      usage_instructions: p.usage_instructions,
      side_effects: p.side_effects,
      image_url: p.image_url || "",
      is_featured: p.is_featured,
      is_active: p.is_active,
    });
    setModalOpen(true);
  };

  const onSave = async (values: ProductFormValues) => {
    setServerError("");
    const isEdit = editingId !== null;
    try {
      const res = await fetch(
        isEdit ? `/api/admin/products/${editingId}` : "/api/admin/products",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...values,
            mrp: values.mrp > 0 ? values.mrp : values.price,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Could not save product";
        setServerError(msg);
        toast.error(msg);
        return;
      }
      queryClient.setQueryData<Product[]>(["admin", "products"], (old = []) =>
        isEdit
          ? old.map((item) => (item.id === data.product.id ? data.product : item))
          : [data.product, ...old]
      );
      queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      toast.success(isEdit ? "Product updated!" : "New product created!");
      setModalOpen(false);
    } catch {
      setServerError("Network error while saving product");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
            SQLite Catalog · Optimistic Stock Updates
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Inventory Management ({products.length})
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setImportOpen(true)}
          >
            <UploadCloud className="h-4 w-4 text-teal-700" />
            Import CSV / JSON
          </Button>
          <Button asChild variant="outline" size="sm">
            <a href="/api/admin/products/export?format=marg">
              <Download className="h-3.5 w-3.5" />
              Marg CSV
            </a>
          </Button>
          <Button asChild variant="outline" size="sm">
            <a href="/api/admin/products/export?format=json">
              <Download className="h-3.5 w-3.5" />
              JSON
            </a>
          </Button>
          <Button type="button" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Medicine
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SKU, medicine name, brand…"
            className="pl-9"
          />
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => setLowStockOnly(e.target.checked)}
            className="accent-amber-600"
          />
          <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
          Low Stock Only
        </label>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">3D Form</th>
                <th className="px-4 py-3">Price / MRP</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Expiry</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => {
                const expStatus = getExpiryStatus(p.expiry_date);
                const isLow = p.stock <= p.low_stock_threshold;
                return (
                  <tr key={p.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {p.image_url ? (
                          <img
                            src={p.image_url}
                            alt={p.name}
                            className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-0.5"
                          />
                        ) : (
                          <span
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[9px] font-extrabold text-white uppercase"
                            style={{ backgroundColor: p.accent_color }}
                          >
                            {p.form.slice(0, 3)}
                          </span>
                        )}
                        <div>
                          <div className="font-semibold text-slate-900">
                            {p.name}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500">
                            {p.sku} · {p.dosage}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {p.category_name}
                    </td>
                    <td className="px-4 py-3 text-xs capitalize text-slate-600">
                      {p.form}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">
                        {formatCurrency(p.price, sym)}
                      </div>
                      {p.mrp > p.price && (
                        <div className="text-[11px] text-slate-400 line-through">
                          {formatCurrency(p.mrp, sym)}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-1.5 py-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            stockMutation.mutate({
                              id: p.id,
                              nextStock: Math.max(0, p.stock - 1),
                            })
                          }
                          className="rounded-full p-1 text-slate-500 hover:bg-white hover:text-slate-900"
                          aria-label="Decrease stock"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span
                          className={`min-w-7 text-center text-xs font-bold ${
                            isLow ? "text-amber-700" : "text-slate-900"
                          }`}
                        >
                          {p.stock}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            stockMutation.mutate({
                              id: p.id,
                              nextStock: p.stock + 1,
                            })
                          }
                          className="rounded-full p-1 text-slate-500 hover:bg-white hover:text-slate-900"
                          aria-label="Increase stock"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span
                        className={
                          expStatus === "expired"
                            ? "font-bold text-rose-700"
                            : expStatus === "soon"
                              ? "font-semibold text-amber-700"
                              : "text-slate-600"
                        }
                      >
                        {formatDate(p.expiry_date)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            p.is_active
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {p.is_active ? "Active" : "Hidden"}
                        </span>
                        {p.requires_rx && (
                          <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                            Rx
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-teal-50 hover:text-teal-700"
                          aria-label={`Edit ${p.name}`}
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete "${p.name}" from inventory?`)) {
                              deleteMutation.mutate(p.id);
                            }
                          }}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          aria-label={`Delete ${p.name}`}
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

      {/* Radix Accessible Dialog + Live 3D Preview + RHF/Zod */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-5xl">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit Medicine" : "Add New Medicine"}
            </DialogTitle>
            <DialogDescription>
              Validated with React Hook Form + Zod. The Three.js 3D model updates live as you edit.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={handleSubmit(onSave)}
            className="mt-5 grid gap-6 lg:grid-cols-12"
            noValidate
          >
            {/* Live 3D Studio Preview Column */}
            <div className="space-y-4 lg:col-span-5">
              <ProductModelViewer
                name={previewName || "Product Name"}
                brand={previewBrand || "MedAura Labs"}
                dosage={previewDosage || "500 mg"}
                packSize={previewPackSize || "30 Units"}
                sku={previewSku || "MED-001"}
                form={previewForm}
                accentColor={previewAccent}
                requiresRx={previewRx}
                heightClassName="h-[240px] sm:h-[300px] lg:h-[340px]"
                compact
              />

              <div className="space-y-1.5">
                <Label htmlFor="prod_form">3D Packaging Form</Label>
                <select
                  id="prod_form"
                  value={previewForm}
                  onChange={(e) =>
                    setValue("form", e.target.value as ProductForm)
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-teal-500"
                >
                  {PRODUCT_FORMS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>

                <div className="space-y-1.5">
                  <Label>Packaging Accent Color</Label>
                  <div className="flex flex-wrap items-center gap-2">
                    {ACCENT_PRESETS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() =>
                          setValue("accent_color", hex, { shouldValidate: true })
                        }
                        className={`h-7 w-7 rounded-full border-2 transition ${
                          previewAccent.toUpperCase() === hex
                            ? "scale-110 border-slate-900"
                            : "border-white shadow-sm"
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                    <input
                      type="color"
                      value={previewAccent}
                      onChange={(e) =>
                        setValue("accent_color", e.target.value, {
                          shouldValidate: true,
                        })
                      }
                      className="h-7 w-10 cursor-pointer rounded border border-slate-200"
                    />
                  </div>
                </div>

                {/* Product Photo Upload */}
                <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="flex items-center justify-between">
                    <Label>Product Photo (JPG, JPEG, PNG, WebP, GIF)</Label>
                    {previewImg && (
                      <button
                        type="button"
                        onClick={() => setValue("image_url", "")}
                        className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-rose-600 hover:underline"
                      >
                        <X className="h-3 w-3" />
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    {previewImg ? (
                      <img
                        src={previewImg}
                        alt="Uploaded preview"
                        className="h-16 w-16 shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-1"
                      />
                    ) : (
                      <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white text-slate-400">
                        <ImagePlus className="h-6 w-6" />
                      </span>
                    )}
                    <label className="flex-1 cursor-pointer rounded-xl border border-dashed border-teal-300 bg-white px-3 py-2.5 text-center text-xs font-semibold text-teal-800 transition hover:bg-teal-50">
                      {uploadingImg ? "Uploading…" : "Choose Image File (max 2 MB)"}
                      <input
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                        className="hidden"
                        disabled={uploadingImg}
                        onChange={handleImageUpload}
                      />
                    </label>
                  </div>
                  <Input
                    placeholder="Or paste external image URL (https://...)"
                    className="h-8 bg-white text-xs"
                    {...register("image_url")}
                  />
                </div>
            </div>

            {/* Fields Column */}
            <div className="grid gap-3.5 sm:grid-cols-2 lg:col-span-7">
              <div className="space-y-1">
                <Label htmlFor="prod_name">Product Name *</Label>
                <Input
                  id="prod_name"
                  aria-invalid={Boolean(errors.name)}
                  {...register("name")}
                />
                {errors.name && (
                  <p className="text-[11px] font-medium text-rose-600">
                    {errors.name.message}
                  </p>
                )}
              </div>
              <div className="space-y-1">
                <Label htmlFor="prod_sku">SKU *</Label>
                <Input
                  id="prod_sku"
                  className="font-mono"
                  aria-invalid={Boolean(errors.sku)}
                  {...register("sku")}
                />
                {errors.sku && (
                  <p className="text-[11px] font-medium text-rose-600">
                    {errors.sku.message}
                  </p>
                )}
              </div>
              <div className="space-y-1">
                <Label htmlFor="prod_brand">Brand *</Label>
                <Input
                  id="prod_brand"
                  aria-invalid={Boolean(errors.brand)}
                  {...register("brand")}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="prod_cat">Category *</Label>
                <select
                  id="prod_cat"
                  {...register("category_id", { valueAsNumber: true })}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-teal-500"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="prod_price">Selling / PTC ({sym}) *</Label>
                <Input
                  id="prod_price"
                  type="number"
                  step="0.01"
                  aria-invalid={Boolean(errors.price)}
                  {...register("price", { valueAsNumber: true })}
                />
                {errors.price && (
                  <p className="text-[11px] font-medium text-rose-600">
                    {errors.price.message}
                  </p>
                )}
              </div>
              <div className="space-y-1">
                <Label htmlFor="prod_mrp">MRP ({sym})</Label>
                <Input
                  id="prod_mrp"
                  type="number"
                  step="0.01"
                  {...register("mrp", { valueAsNumber: true })}
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="prod_ptr">
                  PTR — Price to Retailer ({sym}, for Stock Register)
                </Label>
                <Input
                  id="prod_ptr"
                  type="number"
                  step="0.01"
                  {...register("ptr", { valueAsNumber: true })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="prod_stock">Stock Qty *</Label>
                <Input
                  id="prod_stock"
                  type="number"
                  aria-invalid={Boolean(errors.stock)}
                  {...register("stock", { valueAsNumber: true })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="prod_low">Low Stock Alert At</Label>
                <Input
                  id="prod_low"
                  type="number"
                  {...register("low_stock_threshold", { valueAsNumber: true })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="prod_dosage">Dosage / Strength</Label>
                <Input id="prod_dosage" placeholder="e.g. 650 mg" {...register("dosage")} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="prod_pack">Pack Size</Label>
                <Input id="prod_pack" placeholder="e.g. 15 Tablets" {...register("pack_size")} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="prod_batch">Batch No.</Label>
                <Input id="prod_batch" className="font-mono" {...register("batch_no")} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="prod_expiry">Expiry Date</Label>
                <Input id="prod_expiry" type="date" {...register("expiry_date")} />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="prod_ing">Active Ingredient</Label>
                <Input id="prod_ing" {...register("active_ingredient")} />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="prod_short">Short Description</Label>
                <Input id="prod_short" {...register("short_description")} />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="prod_desc">Full Description & Usage</Label>
                <Textarea id="prod_desc" rows={2} {...register("description")} />
              </div>

              <div className="flex flex-wrap gap-4 sm:col-span-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    className="accent-rose-600"
                    {...register("requires_rx")}
                  />
                  Requires Prescription (Rx)
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    className="accent-teal-600"
                    {...register("is_featured")}
                  />
                  Featured on Home
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    className="accent-emerald-600"
                    {...register("is_active")}
                  />
                  Active in Store
                </label>
              </div>

              {serverError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 sm:col-span-2">
                  {serverError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={isSubmitting}>
                  {isSubmitting
                    ? "Saving…"
                    : editingId
                      ? "Save Changes"
                      : "Create Product"}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ErpImportModal
        open={importOpen}
        onOpenChange={setImportOpen}
        onImported={() => {
          queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
          queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
          queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
        }}
      />
    </div>
  );
}
