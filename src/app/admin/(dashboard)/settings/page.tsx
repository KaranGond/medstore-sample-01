import React from "react";
import { AdminSettingsClient } from "@/components/admin/AdminSettingsClient";
import { getSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function AdminSettingsPage() {
  const settings = getSettings();
  return <AdminSettingsClient initialSettings={settings} />;
}
