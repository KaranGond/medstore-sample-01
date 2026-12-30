import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDashboardMetrics, getSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const metrics = getDashboardMetrics();
    const settings = getSettings();
    return NextResponse.json({ metrics, settings });
  } catch (err) {
    console.error("GET /api/admin/dashboard error:", err);
    return NextResponse.json({ error: "Failed to load dashboard" }, { status: 500 });
  }
}
