import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb, UPLOAD_DIR } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const db = getDb();
  const row = db
    .prepare("SELECT file_name, file_path, file_mime FROM prescriptions WHERE id = ?")
    .get(Number(id)) as
    | { file_name: string; file_path: string; file_mime: string }
    | undefined;

  if (!row || !row.file_path) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const safeName = path.basename(row.file_path);
  const fullPath = path.join(UPLOAD_DIR, safeName);
  if (!fs.existsSync(fullPath)) {
    return NextResponse.json({ error: "File missing on disk" }, { status: 404 });
  }

  const buffer = fs.readFileSync(fullPath);
  const downloadName = (row.file_name || safeName).replace(/["\r\n]/g, "");
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": row.file_mime || "application/octet-stream",
      "Content-Disposition": `inline; filename="${downloadName}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
