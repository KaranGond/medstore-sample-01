import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb, runInTransaction } from "@/lib/db";
import { getOrderById } from "@/lib/queries";
import { updateOrderSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const order = getOrderById(Number(id));
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }
  return NextResponse.json({ order });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const orderId = Number(id);
  const existing = getOrderById(orderId);
  if (!existing) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  try {
    const body = await req.json();
    const parsed = updateOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
    }

    const d = parsed.data;
    const nextStatus = d.status ?? existing.status;

    runInTransaction((db) => {
      // Restore stock if cancelling a previously active order
      if (existing.status !== "cancelled" && nextStatus === "cancelled") {
        const restock = db.prepare(
          "UPDATE products SET stock = stock + ?, updated_at = datetime('now') WHERE id = ?"
        );
        for (const item of existing.items ?? []) {
          if (item.product_id) {
            restock.run(item.quantity, item.product_id);
          }
        }
      } else if (existing.status === "cancelled" && nextStatus !== "cancelled") {
        // Re-reserve stock if un-cancelling
        const reserve = db.prepare(
          "UPDATE products SET stock = MAX(0, stock - ?), updated_at = datetime('now') WHERE id = ?"
        );
        for (const item of existing.items ?? []) {
          if (item.product_id) {
            reserve.run(item.quantity, item.product_id);
          }
        }
      }

      db.prepare(
        `UPDATE orders SET status = ?, admin_notes = ?, whatsapp_sent = ?, updated_at = datetime('now') WHERE id = ?`
      ).run(
        nextStatus,
        d.admin_notes ?? existing.admin_notes,
        (d.whatsapp_sent ?? existing.whatsapp_sent) ? 1 : 0,
        orderId
      );
    });

    const updated = getOrderById(orderId);
    return NextResponse.json({ order: updated });
  } catch (err) {
    console.error("PATCH /api/admin/orders/[id] error:", err);
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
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
  const res = db.prepare("DELETE FROM orders WHERE id = ?").run(Number(id));
  if (Number(res.changes) === 0) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
