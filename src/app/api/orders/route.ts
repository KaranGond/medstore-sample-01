import { NextRequest, NextResponse } from "next/server";
import { runInTransaction } from "@/lib/db";
import { getOrderById, getSettings } from "@/lib/queries";
import { createOrderSchema } from "@/lib/validation";
import { buildOrderWhatsAppMessage, buildOrderWhatsAppUrl } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please check your order details",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.order_type === "delivery" && data.delivery_address.trim().length < 5) {
      return NextResponse.json(
        { error: "Delivery address is required for home delivery" },
        { status: 400 }
      );
    }

    // Aggregate duplicate productId lines
    const mergedMap = new Map<number, number>();
    for (const item of data.items) {
      mergedMap.set(item.productId, (mergedMap.get(item.productId) ?? 0) + item.quantity);
    }

    const settings = getSettings();
    const baseDeliveryFee = Number(settings.delivery_fee || 0);
    const freeThreshold = Number(settings.free_delivery_threshold || 0);

    const createdOrderId = runInTransaction((db) => {
      const getProd = db.prepare(
        "SELECT id, name, sku, price, stock, requires_rx, is_active FROM products WHERE id = ?"
      );
      const decStock = db.prepare(
        "UPDATE products SET stock = stock - ?, updated_at = datetime('now') WHERE id = ? AND stock >= ?"
      );

      let subtotal = 0;
      const lineItems: {
        product_id: number;
        product_name: string;
        sku: string;
        unit_price: number;
        quantity: number;
        requires_rx: number;
        line_total: number;
      }[] = [];

      for (const [productId, quantity] of mergedMap.entries()) {
        const prod = getProd.get(productId) as
          | {
              id: number;
              name: string;
              sku: string;
              price: number;
              stock: number;
              requires_rx: number;
              is_active: number;
            }
          | undefined;
        if (!prod || !prod.is_active) {
          throw new Error(`UNAVAILABLE:Product #${productId} is no longer available.`);
        }
        if (prod.stock < quantity) {
          throw new Error(
            `STOCK:Only ${prod.stock} unit(s) left for ${prod.name}.`
          );
        }
        const upd = decStock.run(quantity, productId, quantity);
        if (Number(upd.changes) === 0) {
          throw new Error(`STOCK:Insufficient stock for ${prod.name}.`);
        }

        const unitPrice = Number(prod.price);
        const lineTotal = Math.round(unitPrice * quantity * 100) / 100;
        subtotal += lineTotal;
        lineItems.push({
          product_id: prod.id,
          product_name: prod.name,
          sku: prod.sku,
          unit_price: unitPrice,
          quantity,
          requires_rx: prod.requires_rx ? 1 : 0,
          line_total: lineTotal,
        });
      }

      subtotal = Math.round(subtotal * 100) / 100;
      const deliveryFee =
        data.order_type === "pickup" || subtotal >= freeThreshold
          ? 0
          : baseDeliveryFee;
      const total = Math.round((subtotal + deliveryFee) * 100) / 100;

      const lastRow = db
        .prepare("SELECT COALESCE(MAX(id), 0) AS max_id FROM orders")
        .get() as { max_id: number };
      const orderCode = `MED-${1001 + Number(lastRow.max_id)}`;

      const res = db
        .prepare(
          `
          INSERT INTO orders (
            order_code, customer_name, customer_phone, customer_email,
            delivery_address, city, pincode, order_type, prescription_note,
            status, payment_method, subtotal, delivery_fee, discount, total,
            whatsapp_sent
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, 0, ?, 1)
        `
        )
        .run(
          orderCode,
          data.customer_name,
          data.customer_phone,
          data.customer_email,
          data.order_type === "pickup" ? "" : data.delivery_address,
          data.order_type === "pickup" ? "" : data.city,
          data.order_type === "pickup" ? "" : data.pincode,
          data.order_type,
          data.prescription_note,
          data.payment_method,
          subtotal,
          deliveryFee,
          total
        );

      const orderId = Number(res.lastInsertRowid);
      const insItem = db.prepare(`
        INSERT INTO order_items (
          order_id, product_id, product_name, sku, unit_price, quantity, requires_rx, line_total
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const li of lineItems) {
        insItem.run(
          orderId,
          li.product_id,
          li.product_name,
          li.sku,
          li.unit_price,
          li.quantity,
          li.requires_rx,
          li.line_total
        );
      }

      return orderId;
    });

    const order = getOrderById(createdOrderId);
    if (!order || !order.items) {
      return NextResponse.json({ error: "Order could not be retrieved" }, { status: 500 });
    }

    const whatsappUrl = buildOrderWhatsAppUrl(order, order.items, settings);
    const whatsappMessage = buildOrderWhatsAppMessage(order, order.items, settings);

    return NextResponse.json(
      { order, whatsappUrl, whatsappMessage },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to place order";
    if (msg.startsWith("STOCK:") || msg.startsWith("UNAVAILABLE:")) {
      return NextResponse.json(
        { error: msg.replace(/^(STOCK|UNAVAILABLE):/, "") },
        { status: 409 }
      );
    }
    console.error("POST /api/orders error:", err);
    return NextResponse.json({ error: "Failed to place order" }, { status: 500 });
  }
}
