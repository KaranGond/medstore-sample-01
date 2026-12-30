import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!/^[a-zA-Z0-9\-]+$/.test(id)) {
      return NextResponse.json({ error: "Invalid image id" }, { status: 400 });
    }
    const db = getDb();
    const row = db
      .prepare("SELECT mime, data FROM product_images WHERE id = ? LIMIT 1")
      .get(id) as { mime: string; data: Uint8Array } | undefined;

    if (!row) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }

    const body = Buffer.from(row.data);
    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": String(row.mime || "application/octet-stream"),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("GET /api/images/[id] error:", err);
    return NextResponse.json({ error: "Failed to read image" }, { status: 500 });
  }
}
