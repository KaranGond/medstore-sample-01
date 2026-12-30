import type { ProductForm } from "./types";

export interface ParsedErpProduct {
  rowNumber: number;
  sku: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  mrp: number;
  ptr: number;
  stock: number;
  low_stock_threshold: number;
  dosage: string;
  pack_size: string;
  form: ProductForm;
  accent_color: string;
  requires_rx: boolean;
  active_ingredient: string;
  expiry_date: string;
  batch_no: string;
  short_description: string;
  image_url: string;
  warnings: string[];
}

export interface ErpParseResult {
  rows: ParsedErpProduct[];
  errors: string[];
  detectedFormat: "json" | "csv";
  mappedHeaders: string[];
}

// RFC 4180 CSV parser handling UTF-8 BOM, quotes, commas inside quotes, CRLF/LF
export function parseCsvMatrix(raw: string): string[][] {
  const text = raw.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n") {
      row.push(cell.trim());
      if (row.some((c) => c !== "")) rows.push(row);
      row = [];
      cell = "";
    } else if (ch === "\r") {
      if (next === "\n") i++;
      row.push(cell.trim());
      if (row.some((c) => c !== "")) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((c) => c !== "")) rows.push(row);
  return rows;
}

function normKey(key: string): string {
  return key
    .toLowerCase()
    .replace(/^\uFEFF/, "")
    .replace(/[^a-z0-9]/g, "");
}

// Comprehensive field alias map supporting Marg ERP 9+, Marg ERP AI+, generic pharmacy CSV & JSON
const FIELD_ALIASES = {
  sku: [
    "sku",
    "itemcode",
    "code",
    "productcode",
    "margcode",
    "barcode",
    "pcode",
    "idcode",
  ],
  name: [
    "name",
    "itemname",
    "productname",
    "product",
    "medicine",
    "medicinename",
    "particulars",
    "item",
    "description",
  ],
  brand: [
    "brand",
    "company",
    "comp",
    "companyname",
    "manufacturer",
    "mfr",
    "mfg",
    "mfgby",
    "marketedby",
    "mkt",
  ],
  category: [
    "category",
    "group",
    "itemgroup",
    "department",
    "subgroup",
    "saltgroup",
    "section",
    "cat",
  ],
  mrp: ["mrp", "maxretailprice", "mrpprice", "mrprate"],
  price: [
    "price",
    "ptc",
    "salerate",
    "rate",
    "sellingprice",
    "ratea",
    "srate",
    "netrate",
    "discrate",
    "spr",
  ],
  ptr: [
    "ptr",
    "prate",
    "purchaserate",
    "cost",
    "costrate",
    "purrate",
    "lcost",
    "landingcost",
    "pprice",
  ],
  stock: [
    "stock",
    "qty",
    "quantity",
    "closingstock",
    "clqty",
    "clstock",
    "bal",
    "balance",
    "openingstock",
    "freeqty",
    "units",
    "available",
    "avlqty",
  ],
  lowStock: [
    "lowstockthreshold",
    "minqty",
    "minstock",
    "reorder",
    "minlevel",
    "reorderlevel",
  ],
  dosage: ["dosage", "strength", "mg", "power", "potency"],
  packSize: ["packsize", "pack", "packing", "unit", "uom", "strip", "size"],
  batchNo: ["batchno", "batch", "batchnumber", "lot", "lotno"],
  expiryDate: ["expirydate", "expiry", "exp", "expdate", "expirydt", "expdt"],
  activeIngredient: [
    "activeingredient",
    "salt",
    "composition",
    "generic",
    "genericname",
    "formula",
    "content",
    "molecule",
  ],
  requiresRx: [
    "requiresrx",
    "rx",
    "schedule",
    "sch",
    "drugschedule",
    "prescription",
    "h1",
    "narcotic",
    "rxrequired",
  ],
  form: ["form", "type", "dosageform", "itemtype", "packtype"],
  shortDesc: ["shortdescription", "shortdesc", "summary", "remarks", "notes"],
  imageUrl: ["imageurl", "image", "photo", "img", "picture", "thumbnail"],
} as const;

function pickValue(
  record: Record<string, unknown>,
  aliases: readonly string[]
): string {
  for (const [k, v] of Object.entries(record)) {
    const nk = normKey(k);
    if (aliases.includes(nk) && v !== null && v !== undefined) {
      const s = String(v).trim();
      if (s !== "") return s;
    }
  }
  return "";
}

function parseNumber(raw: string): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[^\d.\-]/g, "");
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

const MONTH_MAP: Record<string, string> = {
  jan: "01",
  feb: "02",
  mar: "03",
  apr: "04",
  may: "05",
  jun: "06",
  jul: "07",
  aug: "08",
  sep: "09",
  oct: "10",
  nov: "11",
  dec: "12",
};

// Normalizes Marg ERP expiry formats: "08/27", "08/2027", "15/08/2027", "Aug-2027", "2027-08-31"
export function normalizeExpiryDate(raw: string): string {
  const s = raw.trim();
  if (!s) return "";

  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  if (/^\d{4}-\d{2}$/.test(s)) return `${s}-28`;

  const mmyy = s.match(/^(\d{1,2})[\/\-](\d{2})$/);
  if (mmyy) {
    const mm = mmyy[1].padStart(2, "0");
    const yy = `20${mmyy[2]}`;
    if (Number(mm) >= 1 && Number(mm) <= 12) return `${yy}-${mm}-28`;
  }

  const mmyyyy = s.match(/^(\d{1,2})[\/\-](\d{4})$/);
  if (mmyyyy) {
    const mm = mmyyyy[1].padStart(2, "0");
    if (Number(mm) >= 1 && Number(mm) <= 12) return `${mmyyyy[2]}-${mm}-28`;
  }

  const ddmmyyyy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (ddmmyyyy) {
    const dd = ddmmyyyy[1].padStart(2, "0");
    const mm = ddmmyyyy[2].padStart(2, "0");
    const yyyy = ddmmyyyy[3].length === 2 ? `20${ddmmyyyy[3]}` : ddmmyyyy[3];
    if (Number(mm) >= 1 && Number(mm) <= 12 && Number(dd) >= 1 && Number(dd) <= 31) {
      return `${yyyy}-${mm}-${dd}`;
    }
  }

  const monYear = s.match(/^([A-Za-z]{3})[A-Za-z]*[\s\-\/](\d{2,4})$/);
  if (monYear) {
    const mm = MONTH_MAP[monYear[1].toLowerCase()];
    const yyyy = monYear[2].length === 2 ? `20${monYear[2]}` : monYear[2];
    if (mm) return `${yyyy}-${mm}-28`;
  }

  return "";
}

function inferForm(rawForm: string, name: string, pack: string): ProductForm {
  const f = rawForm.toLowerCase().trim();
  if (
    f === "capsule" ||
    f === "bottle" ||
    f === "box" ||
    f === "dropper" ||
    f === "tube" ||
    f === "device"
  ) {
    return f;
  }
  const hay = `${f} ${name} ${pack}`.toLowerCase();
  if (/cap|softgel|gelcap/.test(hay)) return "capsule";
  if (/drop|serum|spray|nasal|eye/.test(hay)) return "dropper";
  if (/gel|cream|oint|balm|lotion|tube/.test(hay)) return "tube";
  if (/oximet|thermo|monitor|bp|device|meter|nebuliz/.test(hay)) return "device";
  if (/syrup|susp|bottle|liquid|tonic|btl/.test(hay)) return "bottle";
  return "box";
}

function parseRequiresRx(raw: string): boolean {
  const s = raw.trim().toLowerCase();
  if (!s) return false;
  if (["0", "false", "no", "otc", "none", "general", "n", "-"].includes(s)) {
    return false;
  }
  return /^(1|true|yes|y|rx|h|h1|x|nrx|schedule\s*h|sch\s*h)/.test(s);
}

const ACCENT_CYCLE = [
  "#0D9488",
  "#0284C7",
  "#4F46E5",
  "#D97706",
  "#E11D48",
  "#0F766E",
];

function makeSkuFromName(name: string, index: number): string {
  const prefix = name
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 4)
    .padEnd(3, "X");
  return `MARG-${prefix}-${String(index + 1).padStart(3, "0")}`;
}

export function parseErpText(rawInput: string): ErpParseResult {
  const trimmed = rawInput.replace(/^\uFEFF/, "").trim();
  const errors: string[] = [];
  const rows: ParsedErpProduct[] = [];

  if (!trimmed) {
    return {
      rows: [],
      errors: ["No CSV or JSON content provided"],
      detectedFormat: "csv",
      mappedHeaders: [],
    };
  }

  let records: Record<string, unknown>[] = [];
  let detectedFormat: "json" | "csv" = "csv";
  let mappedHeaders: string[] = [];

  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    detectedFormat = "json";
    try {
      const parsed = JSON.parse(trimmed);
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.items)
          ? parsed.items
          : Array.isArray(parsed.products)
            ? parsed.products
            : Array.isArray(parsed.data)
              ? parsed.data
              : null;
      if (!list) {
        return {
          rows: [],
          errors: [
            'JSON must be an array of products or an object with "items" / "products" / "data".',
          ],
          detectedFormat: "json",
          mappedHeaders: [],
        };
      }
      records = list.filter(
        (x: unknown): x is Record<string, unknown> =>
          typeof x === "object" && x !== null
      );
      if (records.length > 0) mappedHeaders = Object.keys(records[0]);
    } catch (e) {
      return {
        rows: [],
        errors: [
          `Invalid JSON: ${e instanceof Error ? e.message : "parse error"}`,
        ],
        detectedFormat: "json",
        mappedHeaders: [],
      };
    }
  } else {
    detectedFormat = "csv";
    const matrix = parseCsvMatrix(trimmed);
    if (matrix.length < 2) {
      return {
        rows: [],
        errors: ["CSV must contain a header row and at least one medicine row."],
        detectedFormat: "csv",
        mappedHeaders: [],
      };
    }
    const headers = matrix[0];
    mappedHeaders = headers;
    for (let i = 1; i < matrix.length; i++) {
      const obj: Record<string, unknown> = {};
      headers.forEach((h, colIdx) => {
        if (h) obj[h] = matrix[i][colIdx] ?? "";
      });
      records.push(obj);
    }
  }

  if (records.length > 1000) {
    return {
      rows: [],
      errors: ["Maximum 1,000 rows per bulk import batch. Split larger files."],
      detectedFormat,
      mappedHeaders,
    };
  }

  records.forEach((rec, idx) => {
    const warnings: string[] = [];
    const name = pickValue(rec, FIELD_ALIASES.name);
    if (!name) {
      errors.push(`Row ${idx + 1}: missing medicine / item name — skipped.`);
      return;
    }

    let sku = pickValue(rec, FIELD_ALIASES.sku);
    if (!sku) {
      sku = makeSkuFromName(name, idx);
      warnings.push(`Auto-SKU: ${sku}`);
    }

    const mrpRaw = parseNumber(pickValue(rec, FIELD_ALIASES.mrp));
    const priceRaw = parseNumber(pickValue(rec, FIELD_ALIASES.price));
    const ptrRaw = parseNumber(pickValue(rec, FIELD_ALIASES.ptr));

    const mrp = mrpRaw > 0 ? mrpRaw : priceRaw;
    const price = priceRaw > 0 ? priceRaw : mrpRaw;
    if (price <= 0) {
      errors.push(`Row ${idx + 1} (${name}): missing valid MRP / Sale Rate — skipped.`);
      return;
    }
    const ptr = ptrRaw > 0 ? ptrRaw : Math.round(price * 0.72 * 100) / 100;

    const stock = Math.max(
      0,
      Math.floor(parseNumber(pickValue(rec, FIELD_ALIASES.stock)))
    );
    const lowStock = Math.max(
      0,
      Math.floor(parseNumber(pickValue(rec, FIELD_ALIASES.lowStock)) || 10)
    );
    const brand = pickValue(rec, FIELD_ALIASES.brand) || "Generic Pharma";
    const category = pickValue(rec, FIELD_ALIASES.category) || "Pain & Fever Relief";
    const packSize = pickValue(rec, FIELD_ALIASES.packSize);
    const dosage = pickValue(rec, FIELD_ALIASES.dosage);
    const batchNo = pickValue(rec, FIELD_ALIASES.batchNo);
    const expRaw = pickValue(rec, FIELD_ALIASES.expiryDate);
    const expiryDate = normalizeExpiryDate(expRaw);
    if (expRaw && !expiryDate) {
      warnings.push(`Unrecognized expiry "${expRaw}"`);
    }
    const activeIngredient = pickValue(rec, FIELD_ALIASES.activeIngredient);
    const requiresRx = parseRequiresRx(pickValue(rec, FIELD_ALIASES.requiresRx));
    const form = inferForm(pickValue(rec, FIELD_ALIASES.form), name, packSize);
    const shortDesc =
      pickValue(rec, FIELD_ALIASES.shortDesc) ||
      (activeIngredient ? `${activeIngredient} · ${brand}` : `${name} by ${brand}`);
    const imageUrlRaw = pickValue(rec, FIELD_ALIASES.imageUrl);
    const imageUrl =
      imageUrlRaw &&
      (imageUrlRaw.startsWith("/api/images/") ||
        imageUrlRaw.startsWith("https://") ||
        imageUrlRaw.startsWith("http://"))
        ? imageUrlRaw
        : "";

    rows.push({
      rowNumber: idx + 1,
      sku,
      name,
      brand,
      category,
      price: Math.round(price * 100) / 100,
      mrp: Math.round(mrp * 100) / 100,
      ptr: Math.round(ptr * 100) / 100,
      stock,
      low_stock_threshold: lowStock,
      dosage,
      pack_size: packSize,
      form,
      accent_color: ACCENT_CYCLE[idx % ACCENT_CYCLE.length],
      requires_rx: requiresRx,
      active_ingredient: activeIngredient,
      expiry_date: expiryDate,
      batch_no: batchNo,
      short_description: shortDesc.slice(0, 220),
      image_url: imageUrl,
      warnings,
    });
  });

  return { rows, errors, detectedFormat, mappedHeaders };
}

export const MARG_ERP_CSV_TEMPLATE = [
  "ITEM CODE,ITEM NAME,COMPANY,GROUP,SALT,DOSAGE,PACKING,BATCH,EXP DATE,MRP,P.RATE,SALE RATE,CL QTY,SCHEDULE,IMAGE URL",
  'MARG-1001,Dolo-650 Tablet,Micro Labs,Pain & Fever Relief,Paracetamol IP 650mg,650 mg,15 Tabs Strip,DL-2601,08/27,34.00,22.50,30.00,120,OTC,',
  'MARG-1002,Augmentin 625 Duo,GSK Pharma,Antibiotics,Amoxycillin 500mg + Clavulanic Acid 125mg,625 mg,10 Tabs Strip,AG-9942,11/27,223.00,158.00,199.00,45,H,',
  'MARG-1003,Shelcal 500 Tablet,Torrent Pharma,Vitamins & Immunity,Elemental Calcium 500mg + Vitamin D3 250IU,500 mg,15 Tabs Strip,SC-4410,04/28,132.00,92.00,118.00,80,OTC,',
].join("\n");

export const ERP_JSON_TEMPLATE = JSON.stringify(
  {
    source: "Marg ERP 9+ / AI+ Compatible Export",
    items: [
      {
        "ITEM CODE": "MARG-2001",
        "ITEM NAME": "Pan-D Capsule PR",
        COMPANY: "Alkem Labs",
        GROUP: "Digestive Care",
        SALT: "Pantoprazole 40mg + Domperidone 30mg",
        PACKING: "15 Capsules Strip",
        BATCH: "PD-2612",
        "EXP DATE": "09/27",
        MRP: 215,
        "P.RATE": 148,
        "SALE RATE": 189,
        "CL QTY": 60,
        SCHEDULE: "H",
      },
      {
        sku: "MARG-2002",
        name: "Becosules Z Capsule",
        brand: "Pfizer",
        category: "Vitamins & Immunity",
        active_ingredient: "B-Complex Forte + Vitamin C + Zinc",
        pack_size: "20 Capsules Strip",
        batch_no: "BC-8821",
        expiry_date: "2028-03-31",
        mrp: 58,
        ptr: 40,
        price: 52,
        stock: 95,
        requires_rx: false,
        form: "capsule",
      },
    ],
  },
  null,
  2
);
