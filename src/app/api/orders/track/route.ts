import { NextRequest, NextResponse } from "next/server";
import { getOrderByCodeAndPhone } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const code = req.nextUrl.searchParams.get("code") ?? "";
    const phone = req.nextUrl.searchParams.get("phone") ?? "";
    if (!code.trim() || !phone.trim()) {
      return NextResponse.json(
        { error: "Enter both Order ID and phone number" },
        { status: 400 }
      );
    }
    const order = getOrderByCodeAndPhone(code, phone);
    if (!order) {
      return NextResponse.json(
        { error: "No matching order found. Please check your Order ID and phone number." },
        { status: 404 }
      );
    }
    // Strip internal admin notes before returning publicly
    const { admin_notes: _hidden, ...publicOrder } = order;
    return NextResponse.json({ order: publicOrder });
  } catch (err) {
    console.error("GET /api/orders/track error:", err);
    return NextResponse.json({ error: "Failed to look up order" }, { status: 500 });
  }
}
