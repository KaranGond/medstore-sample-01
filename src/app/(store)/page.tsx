import React from "react";
import { HomeClient } from "@/components/HomeClient";
import { getCategories, getProducts, getSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const settings = getSettings();
  const categories = getCategories();
  const allActive = getProducts();
  const featured = allActive.filter((p) => p.is_featured).slice(0, 6);

  return (
    <HomeClient
      settings={settings}
      categories={categories}
      featured={featured.length > 0 ? featured : allActive.slice(0, 6)}
      stats={{
        productCount: allActive.length,
        categoryCount: categories.length,
      }}
    />
  );
}
