import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getPrescriptions, getSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  return NextResponse.json({
    prescriptions: getPrescriptions(),
    settings: getSettings(),
  });
}
