import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getDb, UPLOAD_DIR } from "@/lib/db";
import { getSettings } from "@/lib/queries";
import { buildPrescriptionWhatsAppUrl } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
};
const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const patientName = String(formData.get("patient_name") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim();
    const notes = String(formData.get("notes") ?? "").trim().slice(0, 1000);
    const fileEntry = formData.get("file");

    if (patientName.length < 2) {
      return NextResponse.json({ error: "Patient name is required" }, { status: 400 });
    }
    if (phone.replace(/\D/g, "").length < 8) {
      return NextResponse.json({ error: "Valid phone / WhatsApp number is required" }, { status: 400 });
    }

    let originalName = "";
    let storedName = "";
    let mime = "";

    if (fileEntry && fileEntry instanceof File && fileEntry.size > 0) {
      if (fileEntry.size > MAX_BYTES) {
        return NextResponse.json(
          { error: "File must be 5 MB or smaller" },
          { status: 400 }
        );
      }
      const ext = ALLOWED_TYPES[fileEntry.type];
      if (!ext) {
        return NextResponse.json(
          { error: "Only JPG, PNG, WebP, or PDF prescription files are allowed" },
          { status: 400 }
        );
      }
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
      originalName = path.basename(fileEntry.name).replace(/[^\w.\- ]/g, "_").slice(0, 120);
      storedName = `${crypto.randomUUID()}${ext}`;
      mime = fileEntry.type;

      const bytes = Buffer.from(await fileEntry.arrayBuffer());
      fs.writeFileSync(path.join(UPLOAD_DIR, storedName), bytes);
    }

    const db = getDb();
    const lastRow = db
      .prepare("SELECT COALESCE(MAX(id), 0) AS max_id FROM prescriptions")
      .get() as { max_id: number };
    const refCode = `RX-${1001 + Number(lastRow.max_id)}`;

    db.prepare(
      `
      INSERT INTO prescriptions (ref_code, patient_name, phone, notes, file_name, file_path, file_mime, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'new')
    `
    ).run(refCode, patientName, phone, notes, originalName, storedName, mime);

    const settings = getSettings();
    const whatsappUrl = buildPrescriptionWhatsAppUrl(
      refCode,
      patientName,
      phone,
      notes,
      Boolean(storedName),
      settings
    );

    return NextResponse.json({ refCode, whatsappUrl }, { status: 201 });
  } catch (err) {
    console.error("POST /api/prescriptions error:", err);
    return NextResponse.json(
      { error: "Failed to submit prescription request" },
      { status: 500 }
    );
  }
}
