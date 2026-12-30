"use client";

import React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Box } from "lucide-react";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/format";
import type { Product, StoreSettings } from "@/lib/types";
import { buildProductWhatsAppUrl } from "@/lib/whatsapp";
import { useCartStore } from "@/store/useCartStore";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "./ui/dialog";
import { WhatsAppIcon } from "./WhatsAppIcon";

const ProductModelViewer = dynamic(
  () =>
    import("./three/ProductModelViewer").then((m) => m.ProductModelViewer),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[360px] items-center justify-center rounded-3xl border border-slate-200 bg-slate-50 text-sm text-slate-500">
        Loading 3D studio model…
      </div>
    ),
  }
);

export function Quick3DModal({
  product,
  settings,
  onClose,
}: {
  product: Product | null;
  settings: StoreSettings;
  onClose: () => void;
}) {
  const addItem = useCartStore((s) => s.addItem);
  const sym = settings.currency_symbol || "₹";

  return (
    <Dialog open={Boolean(product)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl p-5 md:p-6">
        {product && (
          <div className="grid gap-6 md:grid-cols-2">
            <ProductModelViewer
              name={product.name}
              brand={product.brand}
              dosage={product.dosage}
              packSize={product.pack_size}
              sku={product.sku}
              form={product.form}
              accentColor={product.accent_color}
              requiresRx={product.requires_rx}
              heightClassName="h-[240px] sm:h-[320px] md:h-[360px]"
              compact
            />

            <div className="flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="teal">
                    <Box className="h-3 w-3" />
                    Live 3D Inspection
                  </Badge>
                  {product.requires_rx && (
                    <Badge variant="rose">Rx Required</Badge>
                  )}
                </div>
                <p className="mt-3 text-xs font-semibold tracking-wider text-teal-700 uppercase">
                  {product.brand}
                </p>
                <DialogTitle className="mt-1">{product.name}</DialogTitle>
                <DialogDescription className="mt-1">
                  {product.dosage} · {product.pack_size}
                </DialogDescription>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  {product.short_description}
                </p>
              </div>

              <div className="mt-5 space-y-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold text-slate-900">
                    {formatCurrency(product.price, sym)}
                  </span>
                  {product.mrp > product.price && (
                    <span className="text-sm text-slate-400 line-through">
                      {formatCurrency(product.mrp, sym)}
                    </span>
                  )}
                  <span className="ml-auto text-xs font-medium text-emerald-700">
                    {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
                  </span>
                </div>

                <div className="flex gap-2">
                  <Button
                    type="button"
                    disabled={product.stock <= 0}
                    onClick={() => {
                      addItem(product, 1);
                      toast.success(`Added ${product.name} to cart`);
                      onClose();
                    }}
                    className="flex-1"
                  >
                    Add to Cart
                  </Button>
                  <Button asChild variant="whatsapp">
                    <a
                      href={buildProductWhatsAppUrl(product, 1, settings)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <WhatsAppIcon className="h-4 w-4" />
                      Order
                    </a>
                  </Button>
                </div>
                <Link
                  href={`/product/${product.slug}`}
                  onClick={onClose}
                  className="block text-center text-xs font-semibold text-teal-700 hover:underline"
                >
                  View full details, ingredients & usage →
                </Link>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
