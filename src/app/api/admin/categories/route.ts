import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { slugify } from "@/lib/format";
import { getCategories } from "@/lib/queries";
import { categorySchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  return NextResponse.json({ categories: getCategories(true) });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }
    const c = parsed.data;
    const slug = slugify(c.slug || c.name);
    const db = getDb();
    const res = db
      .prepare(
        `INSERT INTO categories (name, slug, description, icon, accent_color, sort_order)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(c.name, slug, c.description, c.icon, c.accent_color, c.sort_order);

    const category = db
      .prepare("SELECT * FROM categories WHERE id = ?")
      .get(Number(res.lastInsertRowid));
    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("UNIQUE")) {
      return NextResponse.json(
        { error: "Category slug already exists" },
        { status: 409 }
      );
    }
    console.error("POST /api/admin/categories error:", err);
    return NextResponse.json({ error: "Failed to create category" }, { status: 500 });
  }
}
