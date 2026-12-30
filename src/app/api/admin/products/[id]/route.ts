import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { slugify } from "@/lib/format";
import { getProductById } from "@/lib/queries";
import { productSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const product = getProductById(Number(id));
  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }
  return NextResponse.json({ product });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const prodId = Number(id);
  const existing = getProductById(prodId);
  if (!existing) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  try {
    const body = await req.json();
    const partialSchema = productSchema.partial();
    const parsed = partialSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const db = getDb();
    const nextSlug = d.slug
      ? slugify(d.slug)
      : d.name
        ? slugify(d.name)
        : existing.slug;

    const nextImg =
      d.image_url !== undefined
        ? d.image_url &&
          (d.image_url.startsWith("/api/images/") ||
            d.image_url.startsWith("https://") ||
            d.image_url.startsWith("http://"))
          ? d.image_url
          : ""
        : existing.image_url;

    db.prepare(
      `
      UPDATE products SET
        sku = ?, name = ?, slug = ?, brand = ?, category_id = ?,
        price = ?, mrp = ?, ptr = ?, stock = ?, low_stock_threshold = ?,
        dosage = ?, pack_size = ?, form = ?, accent_color = ?,
        requires_rx = ?, active_ingredient = ?, expiry_date = ?, batch_no = ?,
        short_description = ?, description = ?, usage_instructions = ?,
        side_effects = ?, image_url = ?, is_featured = ?, is_active = ?,
        updated_at = datetime('now')
      WHERE id = ?
    `
    ).run(
      d.sku ?? existing.sku,
      d.name ?? existing.name,
      nextSlug,
      d.brand ?? existing.brand,
      d.category_id ?? existing.category_id,
      d.price ?? existing.price,
      d.mrp ?? existing.mrp,
      d.ptr ?? existing.ptr,
      d.stock ?? existing.stock,
      d.low_stock_threshold ?? existing.low_stock_threshold,
      d.dosage ?? existing.dosage,
      d.pack_size ?? existing.pack_size,
      d.form ?? existing.form,
      d.accent_color ?? existing.accent_color,
      (d.requires_rx ?? existing.requires_rx) ? 1 : 0,
      d.active_ingredient ?? existing.active_ingredient,
      d.expiry_date ?? existing.expiry_date,
      d.batch_no ?? existing.batch_no,
      d.short_description ?? existing.short_description,
      d.description ?? existing.description,
      d.usage_instructions ?? existing.usage_instructions,
      d.side_effects ?? existing.side_effects,
      nextImg,
      (d.is_featured ?? existing.is_featured) ? 1 : 0,
      (d.is_active ?? existing.is_active) ? 1 : 0,
      prodId
    );

    const updated = getProductById(prodId);
    return NextResponse.json({ product: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("UNIQUE")) {
      return NextResponse.json(
        { error: "SKU or slug already in use by another product" },
        { status: 409 }
      );
    }
    console.error("PATCH /api/admin/products/[id] error:", err);
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const db = getDb();
  const res = db.prepare("DELETE FROM products WHERE id = ?").run(Number(id));
  if (Number(res.changes) === 0) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
