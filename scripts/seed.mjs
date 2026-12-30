import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const dbPath =
  process.env.SQLITE_DB_PATH ||
  path.join(process.cwd(), "data", "medical-store.db");

if (!fs.existsSync(dbPath)) {
  console.log(
    "Database not initialized yet — start the Next.js server (`npm run dev` or `npm start`) and visit any page to auto-create and seed:",
    dbPath
  );
  process.exit(0);
}

const db = new DatabaseSync(dbPath);
const counts = {
  categories: db.prepare("SELECT COUNT(*) as c FROM categories").get().c,
  products: db.prepare("SELECT COUNT(*) as c FROM products").get().c,
  orders: db.prepare("SELECT COUNT(*) as c FROM orders").get().c,
  prescriptions: db.prepare("SELECT COUNT(*) as c FROM prescriptions").get().c,
  users: db.prepare("SELECT COUNT(*) as c FROM users").get().c,
};
console.log("SQLite DB ready at:", dbPath);
console.table(counts);
