import React from "react";
import { AdminPrescriptionsClient } from "@/components/admin/AdminPrescriptionsClient";
import { getPrescriptions, getSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function AdminPrescriptionsPage() {
  const prescriptions = getPrescriptions();
  const settings = getSettings();
  return (
    <AdminPrescriptionsClient
      initialPrescriptions={prescriptions}
      settings={settings}
    />
  );
}
