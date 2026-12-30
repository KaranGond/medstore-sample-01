# MedAura Pharmacy — Modern 3D Medical Store (Next.js + Three.js + SQLite + WhatsApp `wa.me`)

Full-stack medical store web application with interactive Three.js 3D product packaging, native Node SQLite persistence (`node:sqlite`), instant WhatsApp (`wa.me`) ordering, prescription uploads, and an authenticated Admin Panel.

## Tech Stack

- **Framework:** Next.js 16 (App Router) + TypeScript
- **UI & Forms:** Tailwind CSS 4 + shadcn/ui (Radix Dialog, Sheet, Label, Slot, CVA, Sonner toasts) + React Hook Form + Zod
- **State & Data:** Zustand (persisted cart store) + TanStack Query (admin live polling & optimistic mutations)
- **3D Visuals:** Three.js (studio-lit glass hero, 6 live packaging models, molecular canvas)
- **Database & Auth:** Native Node SQLite (`node:sqlite`) + `scrypt` / HttpOnly SQLite sessions
- **Ordering:** WhatsApp (`wa.me`) itemized receipts & admin dispatch templates

## Quick Start

```bash
npm install
npm run dev
```

Open **http://localhost:3000** for the storefront, or **http://localhost:3000/admin** for the Admin Panel.

The SQLite database (`data/medical-store.db`) is **automatically created and seeded** on first request — no external DB server or separate setup needed.

## Default Local Admin Account

- **URL:** `/admin/login`
- **Email:** `admin@medaura.in`
- **Password:** `MedAura@2026`

> Change the password right away inside **Admin → WhatsApp & Settings**, or override defaults on first seed using `.env` variables (`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` — see `.env.example`).

## Key Features

### Interactive Three.js 3D Experience
- **Hero 3D Pharmacy Lab (`HeroPharmacyScene.tsx`)**: Refractive glass capsule with floating bio-active micro-spheres, `RoomEnvironment` softbox reflections, orbiting molecular rings, beveled medical cross prisms, live theme finish selector, and Inspect/Explode toggle.
- **Dynamic 3D Product Viewer (`ProductModelViewer.tsx`)**: Generates live 3D packaging for all 6 forms (`capsule`, `bottle`, `box`, `dropper`, `tube`, `device`) with dynamic CanvasTexture labels straight from the SQLite product record — available on `/product/[slug]`, the quick **3D** modal on cards, and **live inside the Admin Product Editor**!
- **3D Molecular Canvas (`MolecularCanvas.tsx`)**: Subtle interactive backdrop for the Prescription & WhatsApp banner.

### Storefront (`/`, `/shop`, `/product/[slug]`, `/cart`, `/prescription`, `/track`)
- Live search, department/category pills, Rx vs OTC filter, packaging form filter, stock indicator, sorting.
- Persistent Cart Drawer + dedicated checkout (`/cart`) that atomically validates/decrements SQLite stock, computes delivery fees server-side, saves the order (`MED-10xx`), and opens a formatted `https://wa.me/<number>?text=...` receipt.
- Secure Prescription Upload (`/prescription`) saving JPG/PNG/WebP/PDF files outside `public/` under `data/uploads/` with reference code (`RX-10xx`) and WhatsApp handoff.
- Verified Order Tracker (`/track`) requiring both Order ID and phone number.

### Admin Panel (`/admin`)
- Session-based authentication (`scrypt` salted password hashing + SHA-256 hashed HttpOnly SQLite session cookies).
- **Overview**: KPI cards, 7-day revenue bar chart, order status breakdown, low-stock alerts, near-expiry (≤ 90 days) alerts, and quick WhatsApp replies.
- **Inventory**: Full CRUD, quick stock adjustments, live 3D preview editor.
- **Orders**: Status transitions (restores stock automatically when cancelling), internal notes, and 6 pre-filled `wa.me` customer notification templates.
- **Categories**: Create and delete pharmacy departments.
- **Prescriptions**: Securely inspect uploaded files via authenticated API route and reply via WhatsApp.
- **WhatsApp & Settings**: Edit store branding, `wa.me` number (with live preview link), currency symbol, delivery fees, announcement banner, and admin password.

## Production Build

```bash
npm run typecheck
npm run build
npm start
```

Requires Node.js with `node:sqlite` support (verified on Node `v26.4.0`).
