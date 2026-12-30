import React from "react";
import { PrescriptionClient } from "@/components/PrescriptionClient";
import { getSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function PrescriptionPage() {
  const settings = getSettings();
  return <PrescriptionClient settings={settings} />;
}
