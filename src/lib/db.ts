import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { hashPassword } from "./password";
import {
  DEFAULT_SETTINGS,
  SEED_CATEGORIES,
  SEED_ORDERS,
  SEED_PRODUCTS,
} from "./seed-data";

export const IS_SERVERLESS = Boolean(
  process.env.VERCEL ||
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.NETLIFY
);

function resolveDataDir(): string {
  if (process.env.DATA_DIR) {
    return process.env.DATA_DIR;
  }
  if (IS_SERVERLESS) {
    return path.join(os.tmpdir(), "medaura-data");
  }
  const localDir = path.join(process.cwd(), "data");
  try {
    fs.mkdirSync(localDir, { recursive: true });
    return localDir;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "EROFS" || code === "EACCES") {
      return path.join(os.tmpdir(), "medaura-data");
    }
    throw err;
  }
}

export const DATA_DIR = resolveDataDir();
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
export const DB_PATH =
  process.env.SQLITE_DB_PATH || path.join(DATA_DIR, "medical-store.db");

declare global {
  var __medauraDb: DatabaseSync | undefined;
}

function initSchema(db: DatabaseSync) {
  const journalMode = IS_SERVERLESS ? "DELETE" : "WAL";
  db.exec(`
    PRAGMA journal_mode = ${journalMode};
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'staff')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      icon TEXT NOT NULL DEFAULT 'Pill',
      accent_color TEXT NOT NULL DEFAULT '#0D9488',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      brand TEXT NOT NULL DEFAULT '',
      category_id INTEGER NOT NULL,
      price REAL NOT NULL,
      mrp REAL NOT NULL DEFAULT 0,
      ptr REAL NOT NULL DEFAULT 0,
      stock INTEGER NOT NULL DEFAULT 0,
      low_stock_threshold INTEGER NOT NULL DEFAULT 10,
      dosage TEXT NOT NULL DEFAULT '',
      pack_size TEXT NOT NULL DEFAULT '',
      form TEXT NOT NULL DEFAULT 'box' CHECK (form IN ('capsule', 'bottle', 'box', 'dropper', 'tube', 'device')),
      accent_color TEXT NOT NULL DEFAULT '#0D9488',
      requires_rx INTEGER NOT NULL DEFAULT 0,
      active_ingredient TEXT NOT NULL DEFAULT '',
      expiry_date TEXT NOT NULL DEFAULT '',
      batch_no TEXT NOT NULL DEFAULT '',
      short_description TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      usage_instructions TEXT NOT NULL DEFAULT '',
      side_effects TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT NOT NULL UNIQUE,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_email TEXT NOT NULL DEFAULT '',
      delivery_address TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      pincode TEXT NOT NULL DEFAULT '',
      order_type TEXT NOT NULL DEFAULT 'delivery' CHECK (order_type IN ('delivery', 'pickup')),
      prescription_note TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'packed', 'out_for_delivery', 'completed', 'cancelled')),
      payment_method TEXT NOT NULL DEFAULT 'upi_whatsapp' CHECK (payment_method IN ('cod', 'upi_whatsapp', 'pay_at_store')),
      subtotal REAL NOT NULL,
      delivery_fee REAL NOT NULL DEFAULT 0,
      discount REAL NOT NULL DEFAULT 0,
      total REAL NOT NULL,
      whatsapp_sent INTEGER NOT NULL DEFAULT 0,
      admin_notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER,
      product_name TEXT NOT NULL,
      sku TEXT NOT NULL DEFAULT '',
      unit_price REAL NOT NULL,
      quantity INTEGER NOT NULL,
      requires_rx INTEGER NOT NULL DEFAULT 0,
      line_total REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS prescriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ref_code TEXT NOT NULL UNIQUE,
      patient_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      file_name TEXT NOT NULL DEFAULT '',
      file_path TEXT NOT NULL DEFAULT '',
      file_mime TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'quoted', 'fulfilled')),
      admin_notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS product_images (
      id TEXT PRIMARY KEY,
      mime TEXT NOT NULL,
      file_name TEXT NOT NULL DEFAULT '',
      data BLOB NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
    CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
    CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
    CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
  `);

  // Safe migrations for existing DBs
  const cols = db
    .prepare("PRAGMA table_info(products)")
    .all() as { name: string }[];
  if (!cols.some((c) => c.name === "ptr")) {
    db.exec("ALTER TABLE products ADD COLUMN ptr REAL NOT NULL DEFAULT 0;");
  }
  if (!cols.some((c) => c.name === "image_url")) {
    db.exec("ALTER TABLE products ADD COLUMN image_url TEXT NOT NULL DEFAULT '';");
  }
}

function seedDatabase(db: DatabaseSync) {
  const insertSetting = db.prepare(
    "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)"
  );
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
    insertSetting.run(k, v);
  }

  const usersCount = (
    db.prepare("SELECT COUNT(*) as c FROM users").get() as { c: number }
  ).c;
  if (usersCount === 0) {
    const email = process.env.ADMIN_EMAIL || "admin@medaura.in";
    const password = process.env.ADMIN_PASSWORD || "MedAura@2026";
    const name = process.env.ADMIN_NAME || "Dr. Aarav Sharma";
    db.prepare(
      "INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, 'admin')"
    ).run(email, name, hashPassword(password));
  }

  const catCount = (
    db.prepare("SELECT COUNT(*) as c FROM categories").get() as { c: number }
  ).c;
  if (catCount === 0) {
    const insertCat = db.prepare(`
      INSERT INTO categories (name, slug, description, icon, accent_color, sort_order)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const c of SEED_CATEGORIES) {
      insertCat.run(c.name, c.slug, c.description, c.icon, c.accent_color, c.sort_order);
    }
  }

  const prodCount = (
    db.prepare("SELECT COUNT(*) as c FROM products").get() as { c: number }
  ).c;
  if (prodCount === 0) {
    const getCat = db.prepare("SELECT id FROM categories WHERE slug = ?");
    const insertProd = db.prepare(`
      INSERT INTO products (
        sku, name, slug, brand, category_id, price, mrp, ptr, stock, low_stock_threshold,
        dosage, pack_size, form, accent_color, requires_rx, active_ingredient,
        expiry_date, batch_no, short_description, description, usage_instructions,
        side_effects, is_featured, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const p of SEED_PRODUCTS) {
      const cat = getCat.get(p.category_slug) as { id: number } | undefined;
      if (!cat) continue;
      insertProd.run(
        p.sku,
        p.name,
        p.slug,
        p.brand,
        cat.id,
        p.price,
        p.mrp,
        Math.round(p.price * 0.72 * 100) / 100,
        p.stock,
        p.low_stock_threshold,
        p.dosage,
        p.pack_size,
        p.form,
        p.accent_color,
        p.requires_rx ? 1 : 0,
        p.active_ingredient,
        p.expiry_date,
        p.batch_no,
        p.short_description,
        p.description,
        p.usage_instructions,
        p.side_effects,
        p.is_featured ? 1 : 0,
        p.is_active ? 1 : 0
      );
    }
  }

  // Backfill realistic PTR on any pre-existing seeded rows where ptr = 0
  db.exec(
    "UPDATE products SET ptr = ROUND(price * 0.72, 2) WHERE ptr = 0 AND price > 0;"
  );

  const orderCount = (
    db.prepare("SELECT COUNT(*) as c FROM orders").get() as { c: number }
  ).c;
  if (orderCount === 0) {
    const getProd = db.prepare(
      "SELECT id, name, sku, price, requires_rx FROM products WHERE sku = ?"
    );
    const insertOrder = db.prepare(`
      INSERT INTO orders (
        order_code, customer_name, customer_phone, customer_email, delivery_address,
        city, pincode, order_type, prescription_note, status, payment_method,
        subtotal, delivery_fee, discount, total, whatsapp_sent, admin_notes,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 1, '', ?, ?)
    `);
    const insertItem = db.prepare(`
      INSERT INTO order_items (
        order_id, product_id, product_name, sku, unit_price, quantity, requires_rx, line_total
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const fee = Number(DEFAULT_SETTINGS.delivery_fee);
    const freeAt = Number(DEFAULT_SETTINGS.free_delivery_threshold);

    for (const o of SEED_ORDERS) {
      let subtotal = 0;
      const resolvedItems: {
        id: number;
        name: string;
        sku: string;
        price: number;
        quantity: number;
        requires_rx: number;
        line_total: number;
      }[] = [];

      for (const it of o.items) {
        const prod = getProd.get(it.sku) as
          | { id: number; name: string; sku: string; price: number; requires_rx: number }
          | undefined;
        if (!prod) continue;
        const lt = prod.price * it.quantity;
        subtotal += lt;
        resolvedItems.push({
          ...prod,
          quantity: it.quantity,
          line_total: lt,
        });
      }

      const deliveryFee =
        o.order_type === "pickup" || subtotal >= freeAt ? 0 : fee;
      const total = subtotal + deliveryFee;
      const created = new Date(
        Date.now() - o.days_ago * 24 * 60 * 60 * 1000
      )
        .toISOString()
        .replace("T", " ")
        .slice(0, 19);

      const res = insertOrder.run(
        o.order_code,
        o.customer_name,
        o.customer_phone,
        o.customer_email,
        o.delivery_address,
        o.city,
        o.pincode,
        o.order_type,
        o.prescription_note,
        o.status,
        o.payment_method,
        subtotal,
        deliveryFee,
        total,
        created,
        created
      );
      const orderId = Number(res.lastInsertRowid);
      for (const ri of resolvedItems) {
        insertItem.run(
          orderId,
          ri.id,
          ri.name,
          ri.sku,
          ri.price,
          ri.quantity,
          ri.requires_rx,
          ri.line_total
        );
      }
    }
  }

  const rxCount = (
    db.prepare("SELECT COUNT(*) as c FROM prescriptions").get() as { c: number }
  ).c;
  if (rxCount === 0) {
    db.prepare(`
      INSERT INTO prescriptions (ref_code, patient_name, phone, notes, status)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      "RX-1001",
      "Siddharth Iyer",
      "919845112233",
      "Monthly refill for cardiac medicines. Will share Dr. Mehta's prescription on WhatsApp.",
      "new"
    );
  }
}

export function getDb(): DatabaseSync {
  if (globalThis.__medauraDb) {
    return globalThis.__medauraDb;
  }

  let dbPath = DB_PATH;
  let uploadDir = UPLOAD_DIR;
  try {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    fs.mkdirSync(uploadDir, { recursive: true });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "EROFS" || code === "EACCES") {
      const fallbackDir = path.join(os.tmpdir(), "medaura-data");
      dbPath = path.join(fallbackDir, "medical-store.db");
      uploadDir = path.join(fallbackDir, "uploads");
      fs.mkdirSync(fallbackDir, { recursive: true });
      fs.mkdirSync(uploadDir, { recursive: true });
    } else {
      throw err;
    }
  }

  const db = new DatabaseSync(dbPath);
  initSchema(db);
  seedDatabase(db);

  globalThis.__medauraDb = db;
  return db;
}

export function runInTransaction<T>(fn: (db: DatabaseSync) => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn(db);
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
