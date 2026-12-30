import React from "react";
import { ShopClient } from "@/components/ShopClient";
import { getCategories, getProducts, getSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    search?: string;
    rx?: string;
    form?: string;
  }>;
}) {
  const sp = await searchParams;
  const settings = getSettings();
  const categories = getCategories();
  const products = getProducts();

  return (
    <ShopClient
      settings={settings}
      categories={categories}
      initialProducts={products}
      initialCategory={sp.category || "all"}
      initialSearch={sp.search || ""}
      initialRx={sp.rx || "all"}
      initialForm={sp.form || "all"}
    />
  );
}
