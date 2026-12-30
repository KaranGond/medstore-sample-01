import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "Password is required"),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "New password must be at least 8 characters"),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z.string().trim().max(80).optional(),
  description: z.string().trim().max(240).default(""),
  icon: z.string().trim().max(40).default("Pill"),
  accent_color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Must be a hex color")
    .default("#0D9488"),
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
});

export const productSchema = z.object({
  sku: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().max(140).optional(),
  brand: z.string().trim().min(1).max(80),
  category_id: z.coerce.number().int().positive(),
  price: z.coerce.number().positive().max(1000000),
  mrp: z.coerce.number().nonnegative().max(1000000),
  ptr: z.coerce.number().nonnegative().max(1000000).default(0),
  stock: z.coerce.number().int().min(0).max(1000000),
  low_stock_threshold: z.coerce.number().int().min(0).max(10000).default(10),
  dosage: z.string().trim().max(60).default(""),
  pack_size: z.string().trim().max(60).default(""),
  form: z.enum(["capsule", "bottle", "box", "dropper", "tube", "device"]),
  accent_color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Must be a hex color")
    .default("#0D9488"),
  requires_rx: z.boolean().default(false),
  active_ingredient: z.string().trim().max(160).default(""),
  expiry_date: z.string().trim().max(20).default(""),
  batch_no: z.string().trim().max(40).default(""),
  short_description: z.string().trim().max(220).default(""),
  description: z.string().trim().max(3000).default(""),
  usage_instructions: z.string().trim().max(1000).default(""),
  side_effects: z.string().trim().max(1000).default(""),
  image_url: z.string().trim().max(500).default(""),
  is_featured: z.boolean().default(false),
  is_active: z.boolean().default(true),
});

export const createOrderSchema = z.object({
  customer_name: z.string().trim().min(2, "Full name is required").max(100),
  customer_phone: z
    .string()
    .trim()
    .min(8, "Valid WhatsApp / phone number is required")
    .max(20),
  customer_email: z
    .string()
    .trim()
    .email("Enter a valid email")
    .or(z.literal(""))
    .default(""),
  order_type: z.enum(["delivery", "pickup"]).default("delivery"),
  delivery_address: z.string().trim().max(400).default(""),
  city: z.string().trim().max(80).default(""),
  pincode: z.string().trim().max(16).default(""),
  payment_method: z
    .enum(["cod", "upi_whatsapp", "pay_at_store"])
    .default("upi_whatsapp"),
  prescription_note: z.string().trim().max(600).default(""),
  items: z
    .array(
      z.object({
        productId: z.coerce.number().int().positive(),
        quantity: z.coerce.number().int().min(1).max(100),
      })
    )
    .min(1, "Your cart is empty")
    .max(50),
});

export const updateOrderSchema = z.object({
  status: z
    .enum([
      "pending",
      "confirmed",
      "packed",
      "out_for_delivery",
      "completed",
      "cancelled",
    ])
    .optional(),
  admin_notes: z.string().trim().max(1000).optional(),
  whatsapp_sent: z.boolean().optional(),
});

export const updatePrescriptionSchema = z.object({
  status: z.enum(["new", "reviewed", "quoted", "fulfilled"]).optional(),
  admin_notes: z.string().trim().max(1000).optional(),
});

export const settingsSchema = z.object({
  store_name: z.string().trim().min(2).max(80),
  store_tagline: z.string().trim().max(160),
  whatsapp_number: z
    .string()
    .trim()
    .regex(/^\d{8,15}$/, "Use country code + digits only (e.g. 919876543210)"),
  whatsapp_display: z.string().trim().max(30),
  store_email: z.string().trim().email().or(z.literal("")),
  store_address: z.string().trim().max(260),
  store_hours: z.string().trim().max(120),
  license_number: z.string().trim().max(80),
  license_validity: z.string().trim().max(60),
  pharmacy_subdomain: z.string().trim().max(120),
  pharmacy_category: z.string().trim().max(60),
  registered_pharmacist: z.string().trim().max(120),
  pharmacist_photo_url: z.string().trim().max(400),
  store_proprietor: z.string().trim().max(100),
  gstin: z.string().trim().max(30),
  fssai_license: z.string().trim().max(30),
  stock_last_audited_at: z.string().trim().max(40),
  currency_symbol: z.string().trim().min(1).max(6),
  delivery_fee: z.string().regex(/^\d+(\.\d{1,2})?$/),
  free_delivery_threshold: z.string().regex(/^\d+(\.\d{1,2})?$/),
  whatsapp_greeting: z.string().trim().max(400),
  announcement_text: z.string().trim().max(200),
});
