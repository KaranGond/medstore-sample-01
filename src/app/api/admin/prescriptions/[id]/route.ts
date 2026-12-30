import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb, UPLOAD_DIR } from "@/lib/db";
import { updatePrescriptionSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const rxId = Number(id);
  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM prescriptions WHERE id = ?")
    .get(rxId) as Record<string, unknown> | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Prescription not found" }, { status: 404 });
  }

  try {
    const body = await req.json();
    const parsed = updatePrescriptionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
    }
    db.prepare(
      `UPDATE prescriptions SET status = ?, admin_notes = ?, updated_at = datetime('now') WHERE id = ?`
    ).run(
      parsed.data.status ?? String(existing.status),
      parsed.data.admin_notes ?? String(existing.admin_notes),
      rxId
    );
    const updated = db
      .prepare("SELECT * FROM prescriptions WHERE id = ?")
      .get(rxId) as Record<string, unknown>;
    return NextResponse.json({
      prescription: {
        id: Number(updated.id),
        ref_code: String(updated.ref_code),
        patient_name: String(updated.patient_name),
        phone: String(updated.phone),
        notes: String(updated.notes),
        file_name: String(updated.file_name),
        file_mime: String(updated.file_mime),
        has_file: Boolean(updated.file_path),
        status: String(updated.status),
        admin_notes: String(updated.admin_notes),
        created_at: String(updated.created_at),
        updated_at: String(updated.updated_at),
      },
    });
  } catch (err) {
    console.error("PATCH /api/admin/prescriptions/[id] error:", err);
    return NextResponse.json({ error: "Failed to update prescription" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const rxId = Number(id);
  const db = getDb();
  const row = db
    .prepare("SELECT file_path FROM prescriptions WHERE id = ?")
    .get(rxId) as { file_path: string } | undefined;
  if (!row) {
    return NextResponse.json({ error: "Prescription not found" }, { status: 404 });
  }
  if (row.file_path) {
    const safeName = path.basename(row.file_path);
    const full = path.join(UPLOAD_DIR, safeName);
    if (fs.existsSync(full)) {
      fs.unlinkSync(full);
    }
  }
  db.prepare("DELETE FROM prescriptions WHERE id = ?").run(rxId);
  return NextResponse.json({ ok: true });
}
