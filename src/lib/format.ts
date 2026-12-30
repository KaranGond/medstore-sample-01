export const PRODUCT_FORMS = [
  { value: "capsule", label: "Capsule Strip / Gel" },
  { value: "bottle", label: "Vitamin / Tablet Bottle" },
  { value: "box", label: "Medicine Carton Box" },
  { value: "dropper", label: "Serum / Liquid Dropper" },
  { value: "tube", label: "Ointment / Gel Tube" },
  { value: "device", label: "Medical Device" },
] as const;

export const ORDER_STATUS_META = {
  pending: {
    label: "Pending",
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
    dot: "bg-amber-500",
  },
  confirmed: {
    label: "Confirmed",
    bg: "bg-sky-50",
    text: "text-sky-700",
    border: "border-sky-200",
    dot: "bg-sky-500",
  },
  packed: {
    label: "Packed",
    bg: "bg-indigo-50",
    text: "text-indigo-700",
    border: "border-indigo-200",
    dot: "bg-indigo-500",
  },
  out_for_delivery: {
    label: "Out for Delivery",
    bg: "bg-teal-50",
    text: "text-teal-700",
    border: "border-teal-200",
    dot: "bg-teal-500",
  },
  completed: {
    label: "Completed",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
    dot: "bg-emerald-500",
  },
  cancelled: {
    label: "Cancelled",
    bg: "bg-rose-50",
    text: "text-rose-700",
    border: "border-rose-200",
    dot: "bg-rose-500",
  },
} as const;

export const PRESCRIPTION_STATUS_META = {
  new: {
    label: "New",
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
  },
  reviewed: {
    label: "Reviewed",
    bg: "bg-sky-50",
    text: "text-sky-700",
    border: "border-sky-200",
  },
  quoted: {
    label: "Quoted on WA",
    bg: "bg-teal-50",
    text: "text-teal-700",
    border: "border-teal-200",
  },
  fulfilled: {
    label: "Fulfilled",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
  },
} as const;

export function formatCurrency(amount: number, symbol = "₹"): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(safe);
  return `${symbol}${formatted}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function discountPercent(price: number, mrp: number): number {
  if (!mrp || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

export function formatDate(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatDateTime(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function getExpiryStatus(
  expiryDate: string
): "expired" | "soon" | "ok" {
  if (!expiryDate) return "ok";
  const exp = new Date(expiryDate);
  if (Number.isNaN(exp.getTime())) return "ok";
  const now = new Date();
  const diffDays = (exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  if (diffDays < 0) return "expired";
  if (diffDays <= 90) return "soon";
  return "ok";
}

export function safeExternalUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return "#";
  } catch {
    return "#";
  }
}
