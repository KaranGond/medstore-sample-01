import React from "react";
import { AdminProductsClient } from "@/components/admin/AdminProductsClient";
import { getCategories, getProducts, getSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function AdminProductsPage() {
  const products = getProducts({ includeInactive: true, sort: "newest" });
  const categories = getCategories(true);
  const settings = getSettings();

  return (
    <AdminProductsClient
      initialProducts={products}
      categories={categories}
      settings={settings}
    />
  );
}
