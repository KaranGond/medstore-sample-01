import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getProducts } from "@/lib/queries";

export const dynamic = "force-dynamic";

function csvCell(value: string | number | boolean): string {
  let s = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const format = req.nextUrl.searchParams.get("format") || "marg";
  const products = getProducts({ includeInactive: true, sort: "name" });
  const dateTag = new Date().toISOString().slice(0, 10);

  if (format === "json") {
    return new NextResponse(
      JSON.stringify(
        {
          exported_at: new Date().toISOString(),
          format: "Marg ERP 9+ / AI+ Compatible JSON",
          count: products.length,
          items: products.map((p) => ({
            sku: p.sku,
            name: p.name,
            brand: p.brand,
            category: p.category_name ?? "",
            active_ingredient: p.active_ingredient,
            dosage: p.dosage,
            pack_size: p.pack_size,
            form: p.form,
            batch_no: p.batch_no,
            expiry_date: p.expiry_date,
            mrp: p.mrp,
            ptr: p.ptr,
            price: p.price,
            stock: p.stock,
            low_stock_threshold: p.low_stock_threshold,
            requires_rx: p.requires_rx,
            image_url: p.image_url,
          })),
        },
        null,
        2
      ),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="medaura-inventory-${dateTag}.json"`,
        },
      }
    );
  }

  // Marg ERP 9+ / Marg ERP AI+ friendly CSV headers
  const headers = [
    "ITEM CODE",
    "ITEM NAME",
    "COMPANY",
    "GROUP",
    "SALT",
    "DOSAGE",
    "PACKING",
    "BATCH",
    "EXP DATE",
    "MRP",
    "P.RATE",
    "SALE RATE",
    "CL QTY",
    "SCHEDULE",
    "FORM",
    "IMAGE URL",
  ];
  const lines = [
    headers.join(","),
    ...products.map((p) =>
      [
        p.sku,
        p.name,
        p.brand,
        p.category_name ?? "",
        p.active_ingredient,
        p.dosage,
        p.pack_size,
        p.batch_no,
        p.expiry_date,
        p.mrp,
        p.ptr,
        p.price,
        p.stock,
        p.requires_rx ? "H" : "OTC",
        p.form,
        p.image_url,
      ]
        .map(csvCell)
        .join(",")
    ),
  ];

  return new NextResponse("\uFEFF" + lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="medaura-marg-erp-${dateTag}.csv"`,
    },
  });
}
