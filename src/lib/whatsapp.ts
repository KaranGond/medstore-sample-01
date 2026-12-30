import type {
  CartItem,
  Order,
  OrderItem,
  Prescription,
  Product,
  StoreSettings,
} from "./types";
import { formatCurrency } from "./format";

export function normalizeWhatsAppDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) {
    return `91${digits}`;
  }
  return digits;
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const digits = normalizeWhatsAppDigits(phone);
  const encoded = encodeURIComponent(message);
  return digits
    ? `https://wa.me/${digits}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

export function buildGeneralWhatsAppUrl(
  settings: StoreSettings,
  customMessage?: string
): string {
  const text =
    customMessage ||
    settings.whatsapp_greeting ||
    `Hello ${settings.store_name}, I would like to inquire about medicines and availability.`;
  return buildWhatsAppLink(settings.whatsapp_number, text);
}

export function buildCartWhatsAppMessage(
  items: CartItem[],
  settings: StoreSettings
): string {
  if (items.length === 0) {
    return (
      settings.whatsapp_greeting ||
      `Hello ${settings.store_name}, I would like to inquire about medicines and availability.`
    );
  }
  const sym = settings.currency_symbol || "₹";
  const subtotal =
    Math.round(items.reduce((s, i) => s + i.price * i.quantity, 0) * 100) / 100;
  const freeAt = Number(settings.free_delivery_threshold || 0);
  const baseFee = Number(settings.delivery_fee || 0);
  const deliveryFee = subtotal >= freeAt ? 0 : baseFee;
  const total = Math.round((subtotal + deliveryFee) * 100) / 100;
  const hasRx = items.some((i) => i.requiresRx);

  const lines: string[] = [
    `Hello *${settings.store_name}*,`,
    `I would like to order the following items from my cart:`,
    ``,
  ];

  items.forEach((item, idx) => {
    const rxTag = item.requiresRx ? " [Rx]" : "";
    const meta = [item.dosage, item.packSize].filter(Boolean).join(" · ");
    lines.push(
      `${idx + 1}. *${item.name}*${rxTag}`,
      ...(meta ? [`   ${meta}`] : []),
      `   Qty: ${item.quantity} × ${formatCurrency(item.price, sym)} = *${formatCurrency(item.price * item.quantity, sym)}*`
    );
  });

  lines.push(
    ``,
    `Subtotal: ${formatCurrency(subtotal, sym)}`,
    `Estimated Delivery: ${deliveryFee === 0 ? "FREE" : formatCurrency(deliveryFee, sym)}`,
    `*Estimated Total: ${formatCurrency(total, sym)}*`
  );

  if (hasRx) {
    lines.push(
      ``,
      `Note: Includes Rx item(s). I will attach my valid doctor's prescription in this chat.`
    );
  }

  lines.push(``, `Please confirm availability and delivery timeline.`);
  return lines.join("\n");
}

export function buildCartWhatsAppUrl(
  items: CartItem[],
  settings: StoreSettings
): string {
  return buildWhatsAppLink(
    settings.whatsapp_number,
    buildCartWhatsAppMessage(items, settings)
  );
}

export function buildProductWhatsAppUrl(
  product: Pick<
    Product,
    "name" | "brand" | "sku" | "dosage" | "pack_size" | "price" | "requires_rx"
  >,
  quantity: number,
  settings: StoreSettings
): string {
  const sym = settings.currency_symbol || "₹";
  const lineTotal = product.price * quantity;
  const lines = [
    `Hello *${settings.store_name}*,`,
    `I would like to order:`,
    ``,
    `• *${product.name}* (${product.brand})`,
    `  Pack: ${product.dosage} · ${product.pack_size}`,
    `  SKU: ${product.sku}`,
    `  Qty: ${quantity} × ${formatCurrency(product.price, sym)} = *${formatCurrency(lineTotal, sym)}*`,
  ];
  if (product.requires_rx) {
    lines.push(
      ``,
      `Note: This item is marked Rx (prescription required). I can share my prescription here.`
    );
  }
  lines.push(``, `Please confirm availability and delivery timeline.`);
  return buildWhatsAppLink(settings.whatsapp_number, lines.join("\n"));
}

export function buildOrderWhatsAppMessage(
  order: Order,
  items: OrderItem[],
  settings: StoreSettings
): string {
  const sym = settings.currency_symbol || "₹";
  const hasRx = items.some((item) => item.requires_rx);
  const lines: string[] = [
    `*New Order — ${settings.store_name}*`,
    `Order ID: *${order.order_code}*`,
    `Type: ${order.order_type === "pickup" ? "Store Pickup" : "Home Delivery"}`,
    `Payment: ${
      order.payment_method === "upi_whatsapp"
        ? "UPI / Pay via WhatsApp"
        : order.payment_method === "pay_at_store"
          ? "Pay at Store"
          : "Cash on Delivery"
    }`,
    ``,
    `*Customer Details*`,
    `Name: ${order.customer_name}`,
    `Phone: ${order.customer_phone}`,
  ];

  if (order.order_type === "delivery") {
    const addr = [order.delivery_address, order.city, order.pincode]
      .filter(Boolean)
      .join(", ");
    if (addr) lines.push(`Address: ${addr}`);
  }

  lines.push(``, `*Ordered Items*`);
  items.forEach((item, idx) => {
    const rxTag = item.requires_rx ? " [Rx]" : "";
    lines.push(
      `${idx + 1}. ${item.product_name}${rxTag} — Qty ${item.quantity} × ${formatCurrency(item.unit_price, sym)} = *${formatCurrency(item.line_total, sym)}*`
    );
  });

  lines.push(
    ``,
    `Subtotal: ${formatCurrency(order.subtotal, sym)}`,
    `Delivery: ${order.delivery_fee === 0 ? "FREE" : formatCurrency(order.delivery_fee, sym)}`,
    `*Total: ${formatCurrency(order.total, sym)}*`
  );

  if (hasRx) {
    lines.push(
      ``,
      `Prescription Required: I will attach my valid doctor's prescription in this chat.`
    );
  }
  if (order.prescription_note?.trim()) {
    lines.push(``, `Note: ${order.prescription_note.trim()}`);
  }

  lines.push(``, `Please confirm my order. Thank you!`);
  return lines.join("\n");
}

export function buildOrderWhatsAppUrl(
  order: Order,
  items: OrderItem[],
  settings: StoreSettings
): string {
  return buildWhatsAppLink(
    settings.whatsapp_number,
    buildOrderWhatsAppMessage(order, items, settings)
  );
}

export function buildPrescriptionWhatsAppUrl(
  refCode: string,
  patientName: string,
  phone: string,
  notes: string,
  hasFile: boolean,
  settings: StoreSettings
): string {
  const lines = [
    `*Prescription Request — ${settings.store_name}*`,
    `Ref ID: *${refCode}*`,
    `Patient: ${patientName}`,
    `Phone: ${phone}`,
  ];
  if (hasFile) {
    lines.push(
      `File uploaded on website (I can also share it here for instant verification).`
    );
  }
  if (notes?.trim()) {
    lines.push(``, `Notes: ${notes.trim()}`);
  }
  lines.push(``, `Please review and share the quote & delivery time.`);
  return buildWhatsAppLink(settings.whatsapp_number, lines.join("\n"));
}

export type AdminReplyTemplate =
  | "confirmed"
  | "packed"
  | "out_for_delivery"
  | "completed"
  | "cancelled"
  | "rx_request";

export function buildAdminOrderReplyUrl(
  order: Order,
  template: AdminReplyTemplate,
  settings: StoreSettings
): string {
  const sym = settings.currency_symbol || "₹";
  const header = `Hello ${order.customer_name}, this is *${settings.store_name}* regarding Order *${order.order_code}* (${formatCurrency(order.total, sym)}).`;
  const bodies: Record<AdminReplyTemplate, string> = {
    confirmed: `Your order has been *CONFIRMED* and is being prepared by our licensed pharmacist.`,
    packed:
      order.order_type === "pickup"
        ? `Your medicines are *PACKED & READY* for pickup at ${settings.store_address}.`
        : `Your medicines are *PACKED* and will be dispatched shortly.`,
    out_for_delivery: `Your order is *OUT FOR DELIVERY*! Please keep your phone reachable.`,
    completed: `Your order has been *COMPLETED*. Wishing you good health! Reply anytime if you need a refill.`,
    cancelled: `Your order has been *CANCELLED*. Please reply here if you need assistance or wish to reorder.`,
    rx_request: `Could you please share a clear photo of the valid doctor's prescription so our pharmacist can process your Rx item(s)?`,
  };

  const parts = [header, ``, bodies[template]];
  if (order.items && order.items.length > 0) {
    parts.push(``, `*Items:*`);
    order.items.forEach((it, idx) => {
      const rxTag = it.requires_rx ? " [Rx]" : "";
      parts.push(
        `${idx + 1}. ${it.product_name}${rxTag} × ${it.quantity} — ${formatCurrency(it.line_total, sym)}`
      );
    });
    parts.push(`*Total: ${formatCurrency(order.total, sym)}*`);
  }

  return buildWhatsAppLink(order.customer_phone, parts.join("\n"));
}

export function buildAdminPrescriptionReplyUrl(
  rx: Prescription,
  settings: StoreSettings
): string {
  const msg = [
    `Hello ${rx.patient_name}, this is *${settings.store_name}* regarding your Prescription Request *${rx.ref_code}*.`,
    ``,
    `Our pharmacist has reviewed your request. Please reply here if you have any questions about availability, substitutes, or pricing.`,
  ].join("\n");
  return buildWhatsAppLink(rx.phone, msg);
}
