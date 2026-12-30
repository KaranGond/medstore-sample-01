import React from "react";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import { getDashboardMetrics, getSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function AdminDashboardPage() {
  const metrics = getDashboardMetrics();
  const settings = getSettings();
  return <AdminDashboardClient metrics={metrics} settings={settings} />;
}
