import React from "react";
import { TrackOrderClient } from "@/components/TrackOrderClient";
import { getSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function TrackPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const sp = await searchParams;
  const settings = getSettings();
  return <TrackOrderClient settings={settings} initialCode={sp.code || ""} />;
}
