import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { slugify } from "@/lib/format";
import { getProductById, getProducts } from "@/lib/queries";
import { productSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const sp = req.nextUrl.searchParams;
  const products = getProducts({
    includeInactive: true,
    search: sp.get("search") ?? undefined,
    category: sp.get("category") ?? undefined,
    lowStock: sp.get("lowStock") === "true",
    sort: "newest",
  });
  return NextResponse.json({ products });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const p = parsed.data;
    const slug = slugify(p.slug || p.name);
    const db = getDb();

    const catExists = db
      .prepare("SELECT id FROM categories WHERE id = ?")
      .get(p.category_id);
    if (!catExists) {
      return NextResponse.json({ error: "Selected category not found" }, { status: 400 });
    }

    const mrp = p.mrp > 0 ? p.mrp : p.price;
    const ptr = p.ptr > 0 ? p.ptr : Math.round(p.price * 0.72 * 100) / 100;
    const safeImg =
      p.image_url &&
      (p.image_url.startsWith("/api/images/") ||
        p.image_url.startsWith("https://") ||
        p.image_url.startsWith("http://"))
        ? p.image_url
        : "";

    const res = db
      .prepare(
        `
        INSERT INTO products (
          sku, name, slug, brand, category_id, price, mrp, ptr, stock, low_stock_threshold,
          dosage, pack_size, form, accent_color, requires_rx, active_ingredient,
          expiry_date, batch_no, short_description, description, usage_instructions,
          side_effects, image_url, is_featured, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `
      )
      .run(
        p.sku,
        p.name,
        slug,
        p.brand,
        p.category_id,
        p.price,
        mrp,
        ptr,
        p.stock,
        p.low_stock_threshold,
        p.dosage,
        p.pack_size,
        p.form,
        p.accent_color,
        p.requires_rx ? 1 : 0,
        p.active_ingredient,
        p.expiry_date,
        p.batch_no,
        p.short_description,
        p.description,
        p.usage_instructions,
        p.side_effects,
        safeImg,
        p.is_featured ? 1 : 0,
        p.is_active ? 1 : 0
      );

    const product = getProductById(Number(res.lastInsertRowid));
    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("UNIQUE")) {
      return NextResponse.json(
        { error: "A product with this SKU or slug already exists" },
        { status: 409 }
      );
    }
    console.error("POST /api/admin/products error:", err);
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}
