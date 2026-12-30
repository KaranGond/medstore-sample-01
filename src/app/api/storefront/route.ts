import { NextResponse } from "next/server";
import { getCategories, getProducts, getSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const settings = getSettings();
    const categories = getCategories();
    const featured = getProducts({ featured: true, limit: 8 });
    return NextResponse.json({ settings, categories, featured });
  } catch (err) {
    console.error("GET /api/storefront error:", err);
    return NextResponse.json({ error: "Failed to load storefront data" }, { status: 500 });
  }
}
