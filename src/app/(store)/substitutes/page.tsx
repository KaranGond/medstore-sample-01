import React from "react";
import { SubstituteFinderClient } from "@/components/SubstituteFinderClient";
import { getProducts, getSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function SubstitutesPage() {
  const products = getProducts({ sort: "price_asc" });
  const settings = getSettings();

  return <SubstituteFinderClient products={products} settings={settings} />;
}
