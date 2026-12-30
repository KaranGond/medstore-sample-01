import React from "react";
import { StockRegisterClient } from "@/components/StockRegisterClient";
import {
  getLastStockUpdateIso,
  getProducts,
  getSettings,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function StockRegisterPage() {
  const products = getProducts({ sort: "name" });
  const settings = getSettings();
  const lastUpdatedIso = getLastStockUpdateIso();

  return (
    <StockRegisterClient
      products={products}
      settings={settings}
      lastUpdatedIso={lastUpdatedIso}
    />
  );
}
