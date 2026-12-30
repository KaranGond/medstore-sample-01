import React from "react";
import { AdminOrdersClient } from "@/components/admin/AdminOrdersClient";
import { getOrders, getSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function AdminOrdersPage() {
  const orders = getOrders();
  const settings = getSettings();
  return <AdminOrdersClient initialOrders={orders} settings={settings} />;
}
