export type ProductForm =
  | "capsule"
  | "bottle"
  | "box"
  | "dropper"
  | "tube"
  | "device";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "packed"
  | "out_for_delivery"
  | "completed"
  | "cancelled";

export type OrderType = "delivery" | "pickup";

export type PaymentMethod = "cod" | "upi_whatsapp" | "pay_at_store";

export type PrescriptionStatus = "new" | "reviewed" | "quoted" | "fulfilled";

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  icon: string;
  accent_color: string;
  sort_order: number;
  product_count?: number;
  created_at: string;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  slug: string;
  brand: string;
  category_id: number;
  category_name?: string;
  category_slug?: string;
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
  description: string;
  usage_instructions: string;
  side_effects: string;
  image_url: string;
  is_featured: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number | null;
  product_name: string;
  sku: string;
  unit_price: number;
  quantity: number;
  requires_rx: boolean;
  line_total: number;
}

export interface Order {
  id: number;
  order_code: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  delivery_address: string;
  city: string;
  pincode: string;
  order_type: OrderType;
  prescription_note: string;
  status: OrderStatus;
  payment_method: PaymentMethod;
  subtotal: number;
  delivery_fee: number;
  discount: number;
  total: number;
  whatsapp_sent: boolean;
  admin_notes: string;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
}

export interface Prescription {
  id: number;
  ref_code: string;
  patient_name: string;
  phone: string;
  notes: string;
  file_name: string;
  file_mime: string;
  has_file: boolean;
  status: PrescriptionStatus;
  admin_notes: string;
  created_at: string;
  updated_at: string;
}

export interface StoreSettings {
  store_name: string;
  store_tagline: string;
  whatsapp_number: string;
  whatsapp_display: string;
  store_email: string;
  store_address: string;
  store_hours: string;
  license_number: string;
  license_validity: string;
  pharmacy_subdomain: string;
  pharmacy_category: string;
  registered_pharmacist: string;
  pharmacist_photo_url: string;
  store_proprietor: string;
  gstin: string;
  fssai_license: string;
  stock_last_audited_at: string;
  currency_symbol: string;
  delivery_fee: string;
  free_delivery_threshold: string;
  whatsapp_greeting: string;
  announcement_text: string;
}

export interface AdminUser {
  id: number;
  email: string;
  name: string;
  role: "admin" | "staff";
  created_at: string;
}

export interface CartItem {
  productId: number;
  slug: string;
  name: string;
  brand: string;
  sku: string;
  price: number;
  mrp: number;
  dosage: string;
  packSize: string;
  form: ProductForm;
  accentColor: string;
  requiresRx: boolean;
  stock: number;
  quantity: number;
}

export interface DashboardMetrics {
  totalRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  activeProducts: number;
  lowStockCount: number;
  expiringSoonCount: number;
  newPrescriptions: number;
  revenueByDay: { date: string; label: string; revenue: number; orders: number }[];
  ordersByStatus: { status: OrderStatus; count: number }[];
  topCategories: { name: string; count: number; color: string }[];
  lowStockProducts: Product[];
  expiringProducts: Product[];
  recentOrders: Order[];
}
