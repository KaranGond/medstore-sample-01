import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { slugify } from "@/lib/format";
import { categorySchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const catId = Number(id);
  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM categories WHERE id = ?")
    .get(catId) as Record<string, unknown> | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Category not found" }, { status: 404 });
  }

  try {
    const body = await req.json();
    const parsed = categorySchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }
    const c = parsed.data;
    const nextSlug = c.slug
      ? slugify(c.slug)
      : c.name
        ? slugify(c.name)
        : String(existing.slug);

    db.prepare(
      `UPDATE categories SET name = ?, slug = ?, description = ?, icon = ?, accent_color = ?, sort_order = ?
       WHERE id = ?`
    ).run(
      c.name ?? String(existing.name),
      nextSlug,
      c.description ?? String(existing.description),
      c.icon ?? String(existing.icon),
      c.accent_color ?? String(existing.accent_color),
      c.sort_order ?? Number(existing.sort_order),
      catId
    );
    const updated = db.prepare("SELECT * FROM categories WHERE id = ?").get(catId);
    return NextResponse.json({ category: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("UNIQUE")) {
      return NextResponse.json({ error: "Slug already in use" }, { status: 409 });
    }
    console.error("PATCH /api/admin/categories/[id] error:", err);
    return NextResponse.json({ error: "Failed to update category" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const catId = Number(id);
  const db = getDb();
  const count = (
    db
      .prepare("SELECT COUNT(*) as c FROM products WHERE category_id = ?")
      .get(catId) as { c: number }
  ).c;
  if (count > 0) {
    return NextResponse.json(
      { error: `Move or delete ${count} product(s) in this category first.` },
      { status: 409 }
    );
  }
  const res = db.prepare("DELETE FROM categories WHERE id = ?").run(catId);
  if (Number(res.changes) === 0) {
    return NextResponse.json({ error: "Category not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
