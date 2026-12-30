import { NextRequest, NextResponse } from "next/server";
import { getProducts } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const rxParam = searchParams.get("rx");
    const sortParam = searchParams.get("sort");
    const limitRaw = searchParams.get("limit");

    const products = getProducts({
      search: searchParams.get("search") ?? undefined,
      category: searchParams.get("category") ?? undefined,
      form: searchParams.get("form") ?? undefined,
      rx: rxParam === "rx" || rxParam === "otc" ? rxParam : "all",
      inStock: searchParams.get("inStock") === "true",
      featured: searchParams.get("featured") === "true",
      sort:
        sortParam === "price_asc" ||
        sortParam === "price_desc" ||
        sortParam === "newest" ||
        sortParam === "name"
          ? sortParam
          : "featured",
      limit: limitRaw ? Number(limitRaw) : undefined,
    });

    return NextResponse.json({ products });
  } catch (err) {
    console.error("GET /api/products error:", err);
    return NextResponse.json({ error: "Failed to load products" }, { status: 500 });
  }
}
