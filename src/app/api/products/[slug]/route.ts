import { NextResponse } from "next/server";
import { getProductBySlug, getProducts } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const product = getProductBySlug(slug);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    const related = getProducts({
      category: product.category_slug,
      limit: 5,
    })
      .filter((p) => p.id !== product.id)
      .slice(0, 4);

    return NextResponse.json({ product, related });
  } catch (err) {
    console.error("GET /api/products/[slug] error:", err);
    return NextResponse.json({ error: "Failed to load product" }, { status: 500 });
  }
}
