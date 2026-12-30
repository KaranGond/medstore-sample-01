import React from "react";
import { notFound } from "next/navigation";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import { getProductBySlug, getProducts, getSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) {
    notFound();
  }
  const settings = getSettings();
  const allActive = getProducts();
  const baseSalt = (s: string) =>
    s
      .toLowerCase()
      .replace(/\(.*?\)/g, "")
      .replace(/\bip\b|\bbp\b|\busp\b/g, "")
      .replace(/[^a-z0-9+]+/g, " ")
      .trim();

  const targetSalt = baseSalt(product.active_ingredient || "");
  const alternatives = targetSalt
    ? allActive
        .filter(
          (p) =>
            p.id !== product.id &&
            baseSalt(p.active_ingredient || "") === targetSalt
        )
        .sort((a, b) => a.price - b.price)
    : [];

  const related = allActive
    .filter(
      (p) =>
        p.category_slug === product.category_slug &&
        p.id !== product.id &&
        !alternatives.some((alt) => alt.id === p.id)
    )
    .slice(0, 4);

  return (
    <ProductDetailClient
      product={product}
      alternatives={alternatives}
      related={related}
      settings={settings}
    />
  );
}
