import { getDb } from "./db";
import { DEFAULT_SETTINGS } from "./seed-data";
import { getExpiryStatus } from "./format";
import type {
  Category,
  DashboardMetrics,
  Order,
  OrderItem,
  OrderStatus,
  Prescription,
  Product,
  StoreSettings,
} from "./types";

function mapProduct(row: Record<string, unknown>): Product {
  return {
    id: Number(row.id),
    sku: String(row.sku ?? ""),
    name: String(row.name ?? ""),
    slug: String(row.slug ?? ""),
    brand: String(row.brand ?? ""),
    category_id: Number(row.category_id),
    category_name: row.category_name ? String(row.category_name) : undefined,
    category_slug: row.category_slug ? String(row.category_slug) : undefined,
    price: Number(row.price),
    mrp: Number(row.mrp),
    ptr: Number(row.ptr ?? 0),
    stock: Number(row.stock),
    low_stock_threshold: Number(row.low_stock_threshold),
    dosage: String(row.dosage ?? ""),
    pack_size: String(row.pack_size ?? ""),
    form: String(row.form ?? "box") as Product["form"],
    accent_color: String(row.accent_color ?? "#0D9488"),
    requires_rx: Boolean(row.requires_rx),
    active_ingredient: String(row.active_ingredient ?? ""),
    expiry_date: String(row.expiry_date ?? ""),
    batch_no: String(row.batch_no ?? ""),
    short_description: String(row.short_description ?? ""),
    description: String(row.description ?? ""),
    usage_instructions: String(row.usage_instructions ?? ""),
    side_effects: String(row.side_effects ?? ""),
    image_url: String(row.image_url ?? ""),
    is_featured: Boolean(row.is_featured),
    is_active: Boolean(row.is_active),
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
  };
}

function mapOrder(row: Record<string, unknown>): Order {
  return {
    id: Number(row.id),
    order_code: String(row.order_code ?? ""),
    customer_name: String(row.customer_name ?? ""),
    customer_phone: String(row.customer_phone ?? ""),
    customer_email: String(row.customer_email ?? ""),
    delivery_address: String(row.delivery_address ?? ""),
    city: String(row.city ?? ""),
    pincode: String(row.pincode ?? ""),
    order_type: String(row.order_type ?? "delivery") as Order["order_type"],
    prescription_note: String(row.prescription_note ?? ""),
    status: String(row.status ?? "pending") as Order["status"],
    payment_method: String(row.payment_method ?? "upi_whatsapp") as Order["payment_method"],
    subtotal: Number(row.subtotal),
    delivery_fee: Number(row.delivery_fee),
    discount: Number(row.discount),
    total: Number(row.total),
    whatsapp_sent: Boolean(row.whatsapp_sent),
    admin_notes: String(row.admin_notes ?? ""),
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
  };
}

function mapOrderItem(row: Record<string, unknown>): OrderItem {
  return {
    id: Number(row.id),
    order_id: Number(row.order_id),
    product_id: row.product_id === null ? null : Number(row.product_id),
    product_name: String(row.product_name ?? ""),
    sku: String(row.sku ?? ""),
    unit_price: Number(row.unit_price),
    quantity: Number(row.quantity),
    requires_rx: Boolean(row.requires_rx),
    line_total: Number(row.line_total),
  };
}

function mapPrescription(row: Record<string, unknown>): Prescription {
  return {
    id: Number(row.id),
    ref_code: String(row.ref_code ?? ""),
    patient_name: String(row.patient_name ?? ""),
    phone: String(row.phone ?? ""),
    notes: String(row.notes ?? ""),
    file_name: String(row.file_name ?? ""),
    file_mime: String(row.file_mime ?? ""),
    has_file: Boolean(row.file_path),
    status: String(row.status ?? "new") as Prescription["status"],
    admin_notes: String(row.admin_notes ?? ""),
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
  };
}

export function getLastStockUpdateIso(): string {
  const db = getDb();
  const row = db
    .prepare("SELECT MAX(updated_at) AS last_updated FROM products")
    .get() as { last_updated: string | null } | undefined;
  return row?.last_updated ? String(row.last_updated) : new Date().toISOString();
}

export function getSettings(): StoreSettings {
  const db = getDb();
  const rows = db.prepare("SELECT key, value FROM settings").all() as {
    key: string;
    value: string;
  }[];
  const merged: Record<string, string> = { ...DEFAULT_SETTINGS };
  for (const r of rows) {
    merged[r.key] = r.value;
  }
  return merged as unknown as StoreSettings;
}

export function getCategories(includeInactive = false): Category[] {
  const db = getDb();
  const sql = `
    SELECT c.*,
      (
        SELECT COUNT(*) FROM products p
        WHERE p.category_id = c.id ${includeInactive ? "" : "AND p.is_active = 1"}
      ) AS product_count
    FROM categories c
    ORDER BY c.sort_order ASC, c.name ASC
  `;
  const rows = db.prepare(sql).all() as Record<string, unknown>[];
  return rows.map((row) => ({
    id: Number(row.id),
    name: String(row.name ?? ""),
    slug: String(row.slug ?? ""),
    description: String(row.description ?? ""),
    icon: String(row.icon ?? "Pill"),
    accent_color: String(row.accent_color ?? "#0D9488"),
    sort_order: Number(row.sort_order ?? 0),
    product_count: Number(row.product_count ?? 0),
    created_at: String(row.created_at ?? ""),
  }));
}

export interface ProductFilters {
  search?: string;
  category?: string;
  form?: string;
  rx?: "all" | "rx" | "otc";
  inStock?: boolean;
  featured?: boolean;
  lowStock?: boolean;
  includeInactive?: boolean;
  sort?: "featured" | "price_asc" | "price_desc" | "newest" | "name";
  limit?: number;
}

export function getProducts(filters: ProductFilters = {}): Product[] {
  const db = getDb();
  const where: string[] = [];
  const params: (string | number)[] = [];

  if (!filters.includeInactive) {
    where.push("p.is_active = 1");
  }
  if (filters.featured) {
    where.push("p.is_featured = 1");
  }
  if (filters.inStock) {
    where.push("p.stock > 0");
  }
  if (filters.lowStock) {
    where.push("p.stock <= p.low_stock_threshold");
  }
  if (filters.category && filters.category !== "all") {
    where.push("c.slug = ?");
    params.push(filters.category);
  }
  if (filters.form && filters.form !== "all") {
    where.push("p.form = ?");
    params.push(filters.form);
  }
  if (filters.rx === "rx") {
    where.push("p.requires_rx = 1");
  } else if (filters.rx === "otc") {
    where.push("p.requires_rx = 0");
  }
  if (filters.search?.trim()) {
    const q = `%${filters.search.trim()}%`;
    where.push(
      "(p.name LIKE ? OR p.brand LIKE ? OR p.sku LIKE ? OR p.active_ingredient LIKE ? OR p.short_description LIKE ? OR c.name LIKE ?)"
    );
    params.push(q, q, q, q, q, q);
  }

  let orderBy = "p.is_featured DESC, p.created_at DESC";
  switch (filters.sort) {
    case "price_asc":
      orderBy = "p.price ASC";
      break;
    case "price_desc":
      orderBy = "p.price DESC";
      break;
    case "name":
      orderBy = "p.name ASC";
      break;
    case "newest":
      orderBy = "p.created_at DESC, p.id DESC";
      break;
  }

  const limitSql =
    filters.limit && Number.isFinite(filters.limit)
      ? `LIMIT ${Math.max(1, Math.min(200, Math.floor(filters.limit)))}`
      : "";

  const sql = `
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p
    JOIN categories c ON c.id = p.category_id
    ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
    ORDER BY ${orderBy}
    ${limitSql}
  `;

  const rows = db.prepare(sql).all(...params) as Record<string, unknown>[];
  return rows.map(mapProduct);
}

export function getProductBySlug(
  slug: string,
  includeInactive = false
): Product | null {
  const db = getDb();
  const row = db
    .prepare(
      `
      SELECT p.*, c.name AS category_name, c.slug AS category_slug
      FROM products p
      JOIN categories c ON c.id = p.category_id
      WHERE p.slug = ? ${includeInactive ? "" : "AND p.is_active = 1"}
      LIMIT 1
    `
    )
    .get(slug) as Record<string, unknown> | undefined;
  return row ? mapProduct(row) : null;
}

export function getProductById(id: number): Product | null {
  const db = getDb();
  const row = db
    .prepare(
      `
      SELECT p.*, c.name AS category_name, c.slug AS category_slug
      FROM products p
      JOIN categories c ON c.id = p.category_id
      WHERE p.id = ?
      LIMIT 1
    `
    )
    .get(id) as Record<string, unknown> | undefined;
  return row ? mapProduct(row) : null;
}

export function getOrders(status?: string, search?: string): Order[] {
  const db = getDb();
  const where: string[] = [];
  const params: string[] = [];
  if (status && status !== "all") {
    where.push("status = ?");
    params.push(status);
  }
  if (search?.trim()) {
    const q = `%${search.trim()}%`;
    where.push(
      "(order_code LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ?)"
    );
    params.push(q, q, q);
  }
  const rows = db
    .prepare(
      `SELECT * FROM orders ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY id DESC`
    )
    .all(...params) as Record<string, unknown>[];

  const getItems = db.prepare(
    "SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC"
  );
  return rows.map((row) => {
    const order = mapOrder(row);
    const itemRows = getItems.all(order.id) as Record<string, unknown>[];
    order.items = itemRows.map(mapOrderItem);
    return order;
  });
}

export function getOrderById(id: number): Order | null {
  const db = getDb();
  const row = db.prepare("SELECT * FROM orders WHERE id = ?").get(id) as
    | Record<string, unknown>
    | undefined;
  if (!row) return null;
  const order = mapOrder(row);
  const itemRows = db
    .prepare("SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC")
    .all(order.id) as Record<string, unknown>[];
  order.items = itemRows.map(mapOrderItem);
  return order;
}

export function getOrderByCodeAndPhone(
  orderCode: string,
  phone: string
): Order | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM orders WHERE UPPER(order_code) = UPPER(?)")
    .get(orderCode.trim()) as Record<string, unknown> | undefined;
  if (!row) return null;

  const storedDigits = String(row.customer_phone ?? "").replace(/\D/g, "");
  const inputDigits = phone.replace(/\D/g, "");
  if (inputDigits.length < 6) return null;
  if (
    !storedDigits.endsWith(inputDigits.slice(-10)) &&
    !inputDigits.endsWith(storedDigits.slice(-10))
  ) {
    return null;
  }

  const order = mapOrder(row);
  const itemRows = db
    .prepare("SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC")
    .all(order.id) as Record<string, unknown>[];
  order.items = itemRows.map(mapOrderItem);
  return order;
}

export function getPrescriptions(): Prescription[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM prescriptions ORDER BY id DESC")
    .all() as Record<string, unknown>[];
  return rows.map(mapPrescription);
}

export function getDashboardMetrics(): DashboardMetrics {
  const db = getDb();
  const allProducts = getProducts({ includeInactive: true });
  const allOrders = getOrders();
  const categories = getCategories(true);

  const nonCancelled = allOrders.filter((o) => o.status !== "cancelled");
  const totalRevenue = nonCancelled.reduce((sum, o) => sum + o.total, 0);
  const pendingOrders = allOrders.filter((o) => o.status === "pending").length;
  const completedOrders = allOrders.filter((o) => o.status === "completed").length;
  const activeProducts = allProducts.filter((p) => p.is_active).length;

  const lowStockProducts = allProducts
    .filter((p) => p.is_active && p.stock <= p.low_stock_threshold)
    .sort((a, b) => a.stock - b.stock);

  const expiringProducts = allProducts
    .filter((p) => {
      if (!p.is_active || !p.expiry_date) return false;
      const st = getExpiryStatus(p.expiry_date);
      return st === "expired" || st === "soon";
    })
    .sort((a, b) => a.expiry_date.localeCompare(b.expiry_date));

  const newPrescriptions = (
    db
      .prepare("SELECT COUNT(*) as c FROM prescriptions WHERE status = 'new'")
      .get() as { c: number }
  ).c;

  // Last 7 days revenue series
  const revenueByDay: DashboardMetrics["revenueByDay"] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    const label = new Intl.DateTimeFormat("en-IN", {
      weekday: "short",
    }).format(d);
    const dayOrders = nonCancelled.filter((o) => o.created_at.slice(0, 10) === key);
    revenueByDay.push({
      date: key,
      label,
      revenue: dayOrders.reduce((s, o) => s + o.total, 0),
      orders: dayOrders.length,
    });
  }

  const statuses: OrderStatus[] = [
    "pending",
    "confirmed",
    "packed",
    "out_for_delivery",
    "completed",
    "cancelled",
  ];
  const ordersByStatus = statuses.map((status) => ({
    status,
    count: allOrders.filter((o) => o.status === status).length,
  }));

  const topCategories = categories.map((c) => ({
    name: c.name,
    count: Number(c.product_count ?? 0),
    color: c.accent_color,
  }));

  return {
    totalRevenue,
    totalOrders: allOrders.length,
    pendingOrders,
    completedOrders,
    activeProducts,
    lowStockCount: lowStockProducts.length,
    expiringSoonCount: expiringProducts.length,
    newPrescriptions,
    revenueByDay,
    ordersByStatus,
    topCategories,
    lowStockProducts: lowStockProducts.slice(0, 6),
    expiringProducts: expiringProducts.slice(0, 6),
    recentOrders: allOrders.slice(0, 6),
  };
}
