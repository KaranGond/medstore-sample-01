import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getOrders, getSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const sp = req.nextUrl.searchParams;
  const orders = getOrders(
    sp.get("status") ?? undefined,
    sp.get("search") ?? undefined
  );
  const settings = getSettings();
  return NextResponse.json({ orders, settings });
}
