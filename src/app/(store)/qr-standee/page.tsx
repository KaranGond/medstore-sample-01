import React from "react";
import { QrStandeeClient } from "@/components/QrStandeeClient";
import { getSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function QrStandeePage() {
  const settings = getSettings();
  return <QrStandeeClient settings={settings} />;
}
