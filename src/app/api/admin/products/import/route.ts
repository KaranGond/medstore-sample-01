import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { runInTransaction } from "@/lib/db";
import { parseErpText } from "@/lib/erp-import";
import { slugify } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const rawText = typeof body?.raw === "string" ? body.raw : "";
    const mode: "upsert" | "skip" = body?.mode === "skip" ? "skip" : "upsert";

    if (!rawText.trim()) {
      return NextResponse.json(
        { error: "Paste or upload CSV / JSON content first" },
        { status: 400 }
      );
    }

    const parsed = parseErpText(rawText);
    if (parsed.rows.length === 0) {
      return NextResponse.json(
        {
          error: parsed.errors[0] || "No valid medicine rows found",
          errors: parsed.errors,
        },
        { status: 400 }
      );
    }

    const summary = runInTransaction((db) => {
      const findCat = db.prepare(
        "SELECT id FROM categories WHERE slug = ? OR LOWER(name) = LOWER(?) LIMIT 1"
      );
      const createCat = db.prepare(
        `INSERT INTO categories (name, slug, description, icon, accent_color, sort_order)
         VALUES (?, ?, ?, 'Pill', ?, 99)`
      );
      const findProdBySku = db.prepare(
        "SELECT id, slug FROM products WHERE sku = ? LIMIT 1"
      );
      const findProdBySlug = db.prepare(
        "SELECT id FROM products WHERE slug = ? LIMIT 1"
      );
      const insertProd = db.prepare(`
        INSERT INTO products (
          sku, name, slug, brand, category_id, price, mrp, ptr, stock, low_stock_threshold,
          dosage, pack_size, form, accent_color, requires_rx, active_ingredient,
          expiry_date, batch_no, short_description, image_url, is_featured, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1)
      `);
      const updateProd = db.prepare(`
        UPDATE products SET
          name = ?, brand = ?, category_id = ?, price = ?, mrp = ?, ptr = ?,
          stock = ?, low_stock_threshold = ?, dosage = ?, pack_size = ?, form = ?,
          requires_rx = ?, active_ingredient = ?, expiry_date = ?, batch_no = ?,
          short_description = ?,
          image_url = CASE WHEN ? != '' THEN ? ELSE image_url END,
          updated_at = datetime('now')
        WHERE id = ?
      `);

      let inserted = 0;
      let updated = 0;
      let skipped = 0;
      let categoriesCreated = 0;
      const rowErrors = [...parsed.errors];

      for (const r of parsed.rows) {
        const catSlug = slugify(r.category) || "general-care";
        let cat = findCat.get(catSlug, r.category) as { id: number } | undefined;
        if (!cat) {
          const catRes = createCat.run(
            r.category,
            catSlug,
            `Imported from ERP (${r.category})`,
            r.accent_color
          );
          cat = { id: Number(catRes.lastInsertRowid) };
          categoriesCreated++;
        }

        const existing = findProdBySku.get(r.sku) as
          | { id: number; slug: string }
          | undefined;

        if (existing) {
          if (mode === "skip") {
            skipped++;
            continue;
          }
          updateProd.run(
            r.name,
            r.brand,
            cat.id,
            r.price,
            r.mrp,
            r.ptr,
            r.stock,
            r.low_stock_threshold,
            r.dosage,
            r.pack_size,
            r.form,
            r.requires_rx ? 1 : 0,
            r.active_ingredient,
            r.expiry_date,
            r.batch_no,
            r.short_description,
            r.image_url,
            r.image_url,
            existing.id
          );
          updated++;
        } else {
          let slug = slugify(r.name) || slugify(r.sku);
          if (findProdBySlug.get(slug)) {
            slug = `${slug}-${slugify(r.sku)}`.slice(0, 120);
          }
          try {
            insertProd.run(
              r.sku,
              r.name,
              slug,
              r.brand,
              cat.id,
              r.price,
              r.mrp,
              r.ptr,
              r.stock,
              r.low_stock_threshold,
              r.dosage,
              r.pack_size,
              r.form,
              r.accent_color,
              r.requires_rx ? 1 : 0,
              r.active_ingredient,
              r.expiry_date,
              r.batch_no,
              r.short_description,
              r.image_url
            );
            inserted++;
          } catch (e) {
            rowErrors.push(
              `Row ${r.rowNumber} (${r.sku}): ${e instanceof Error ? e.message : "DB error"}`
            );
            skipped++;
          }
        }
      }

      return { inserted, updated, skipped, categoriesCreated, errors: rowErrors };
    });

    return NextResponse.json({
      ok: true,
      detectedFormat: parsed.detectedFormat,
      ...summary,
    });
  } catch (err) {
    console.error("POST /api/admin/products/import error:", err);
    return NextResponse.json(
      { error: "Failed to import medicines" },
      { status: 500 }
    );
  }
}
