# Rental Management System

> End-to-end product rental operations — from catalog browsing and quotations to pickup, return, and deposit settlement — in a single, self-hosted platform.

![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)
![Express](https://img.shields.io/badge/Express-4.19-grey?logo=express)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![Prisma](https://img.shields.io/badge/Prisma-5.20-2D3748?logo=prisma)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-06B6D4?logo=tailwindcss)
![License: MIT](https://img.shields.io/badge/License-MIT-green)

---

## Overview

The Rental Management System is a full-stack web application that digitises the complete lifecycle of a product rental business — from customer self-service checkout and admin quotation workflows to pickup confirmation, two-step return inspection, and atomic deposit settlement with late-fee calculation. It is designed for rental businesses that need a single, authoritative platform to manage inventory, pricing, customer accounts, and financial records without relying on spreadsheets or disconnected tools.

Built for the **Odoo × Adamas University Hackathon 2026 — Grand Finale**.

---

## Problem It Solves

Rental businesses — equipment hire, furniture rental, event gear — typically suffer from:

| Pain Point | How This System Addresses It |
|---|---|
| No centralised operations dashboard | Live KPI dashboard with active rentals, overdue orders, upcoming pickups/returns, and revenue — computed in real time via aggregation queries |
| Manual, error-prone late-fee calculation | Configurable late-fee rules (rate, grace period, max cap, hourly/daily/weekly/monthly unit) — fees calculated and applied automatically at settlement |
| Security deposits tracked outside the system | Deposit held at checkout, full audit history (HELD → DEDUCTED/REFUNDED) logged per-order; settlement is a single atomic transaction |
| Invoices generated ad hoc | Invoice auto-generated at order creation; late fees reflected in invoice total at settlement |
| Stock not decremented on pickup | Pickup confirmation atomically decrements stock and logs a `StockMovement` record |
| No customer self-service | Portal for catalog browsing, cart, checkout, and order tracking without admin involvement |

---

## Key Features

### Admin

- **Product Catalogue Management** — Products, variants (Size/Color/Brand/Manufacturer attributes), and stock tracking per variant
- **Pricelist Management** — Default and time-scoped pricelists; per-variant or per-product pricing against rental periods
- **Rental Period Configuration** — Hourly, daily, weekly, and monthly periods with configurable duration
- **Quotation Workflow** — Create quotations with line items, attach reusable templates (custom header/footer), send to customers, and confirm to convert to a `RentalOrder`
- **Late Fee Rules** — Per-rule: rate per unit, time unit, grace period, and maximum cap
- **Pickup Management** — Confirm pickup with a per-order checklist and **barcode scanning**; stock is decremented atomically in a single `$transaction`.
- **Two-Step Return & Settle** — Step 1: log inspection (condition, damage, missing accessories, repair status); Step 2: admin explicitly triggers settlement — late fees calculated, deposit deducted/refunded, invoice updated, all in one atomic `$transaction`.
- **Repair Tracking Workflow** — Returns flagged with damage enter a dedicated repair tracking pipeline (`PENDING` → `IN_PROGRESS` → `COMPLETED`) with full history logs.
- **Predictive Maintenance** — Layer 1 (rule-based damage-rate scoring) runs automatically; Layer 2 (OpenAI-powered narrative recommendations) runs only if `OPENAI_API_KEY` is configured.
- **Route Optimisation** — Store location defined via `STORE_LATITUDE` and `STORE_LONGITUDE` for intelligent dispatch routing.
- **Deposit Audit Trail** — Every deposit action (HELD, DEDUCTED, REFUNDED) logged as a `DepositHistoryEntry`
- **Live Operations Dashboard** — Active Rentals, Due Today, Upcoming Pickups, Upcoming Returns, Overdue Rentals, Rental Revenue, Deposits Held, Late Fee Collection
- **Tenant & Lease Management** — View portal user accounts and manage rental orders (read, cancel)

### Portal User

- **Registration & Login** — JWT-based auth with bcrypt password hashing; refresh token sessions persisted in the database
- **Product Catalog Browsing** — Pricelist-driven pricing displayed per variant
- **Cart & Checkout** — Select rental period, start date, quantity; choose store pickup or shipping with address capture
- **Order Tracking** — View full order lifecycle status (CONFIRMED → PICKED_UP → RETURNED / LATE_RETURNED)
- **Payments & Invoice View** — View rental payment, deposit payment, and generated invoice per order.
- **In-App Notifications** — Receive automated alerts for order status changes (e.g., pickup dispatched, return received, deposit settled).
- **Profile & Address Management** — Update personal details and manage saved addresses.

---

## Tech Stack

### Frontend

| Package | Version |
|---|---|
| Next.js (App Router) | 14.2.35 |
| React | ^18 |
| TypeScript | ^5 |
| Tailwind CSS | ^3.4.1 |
| Zustand (state management) | ^5.0.14 |
| Zod (form validation) | ^4.4.3 |
| Radix UI (dialog, label, slot) | ^1.x |
| class-variance-authority + tailwind-merge | shadcn/ui-style primitives |
| lucide-react | ^0.460.0 |

### Backend

| Package | Version |
|---|---|
| Node.js + Express | ^4.19.2 |
| TypeScript | ^5.5.3 |
| Prisma Client | ^5.20.0 |
| jsonwebtoken | ^9.0.2 |
| bcryptjs | ^2.4.3 |
| Zod (request validation) | ^3.23.8 |
| cookie-parser, cors, dotenv | standard middleware |

### Database

| | |
|---|---|
| Engine | PostgreSQL 16 |
| ORM | Prisma 5.20 |
| Hosting | Self-hosted (no BaaS — intentional design constraint) |

---

## Architecture Overview

The project is a **monorepo** managed with npm workspaces containing three packages: `frontend`, `backend`, and `prisma`.

**Backend** follows a strict layered architecture per feature module:
```
Route → Controller → Service → Repository → Prisma Client
```
Business logic lives exclusively in the service layer; repositories are the only layer that touches Prisma; controllers only parse/validate requests and call the service.

**Frontend** uses Next.js 14 App Router with route groups for clean role separation (`(auth)`, `(admin)`, `(portal)`). Global state is managed with Zustand stores; API calls go through typed client wrappers (`lib/api.ts`, `lib/portalApi.ts`).

---

## Database Schema

PostgreSQL via Prisma — approximately **30 models** covering the full rental lifecycle.

📄 See [`prisma/schema.prisma`](./prisma/schema.prisma) for the full schema.

### Order Lifecycle

```
Quotation (optional admin offline path)
    │
    ▼
RentalOrder ──── RentalOrderLine[] (variant + period + dates)
    │
    ├── Payment[]          (RENTAL_PAYMENT + SECURITY_DEPOSIT, both at checkout)
    ├── SecurityDeposit    (HELD → PARTIALLY_DEDUCTED / REFUNDED)
    │       └── DepositHistoryEntry[]   (full audit trail)
    ├── Invoice            (auto-generated; totalAmount updated on late settle)
    │
    ├── Pickup             (confirmedAt + PickupChecklistItem[])
    │
    └── Return             (inspection data: damage, condition, repair status)
            │
            └── Settle (explicit admin action)
                    ├── [on-time]  → Deposit REFUNDED in full
                    └── [late]     → LateFeeCharge created, Deposit DEDUCTED,
                                     remainder REFUNDED, Invoice updated
                                     (all in a single Prisma $transaction)
```

### Notable Engineering Decisions

- **Atomic settlement** — Late fee calculation, deposit status update, deposit history logging, invoice update, stock movement, and order status change are wrapped in a single `prisma.$transaction`. They all commit or none do.
- **Idempotency guard** — `settleDeposit()` checks `deposit.status !== 'HELD'` before proceeding. A second settle attempt on the same deposit is rejected with a `400` error, preventing accidental double-refunds.
- **Timing-attack mitigation on login** — A dummy `bcrypt.compare()` runs even when the email doesn't exist in the database, so response timing doesn't leak which email addresses are registered.

---

## Getting Started

### Prerequisites

- Node.js ≥ 18
- PostgreSQL 16 (local install or Docker)
- npm ≥ 9

### Setup

```bash
# 1. Clone and install (npm workspaces — installs all three packages in one command)
git clone <repo-url>
cd rental_management_system
npm install

# 2. Set up environment variables
cp .env.example .env
# Edit .env with your local DATABASE_URL, JWT_SECRET, etc.

# 3. Start PostgreSQL (if using Docker)
docker run --name rms-db \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=rental_management_db \
  -p 5432:5432 -d postgres:16

# 4. Run migrations, generate Prisma client, and seed demo data
npm run prisma:migrate
npm run prisma:generate
npx prisma db seed

# 5. Start both frontend and backend concurrently
npm run dev
# frontend → http://localhost:3000
# backend  → http://localhost:3001
```

### Other Useful Scripts

```bash
npm run build          # Build backend (tsc) then frontend (next build)
npm run typecheck      # Run tsc --noEmit across both workspaces
npm run prisma:studio  # Open Prisma Studio visual DB browser at localhost:5555
```

### Demo Credentials (after seeding)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@rms.dev` | `Admin@123` |
| Portal User | `jane@portal.dev` | `Portal@123` |

---

## Environment Variables

```env
# Backend
DATABASE_URL="postgresql://postgres:password@localhost:5432/rental_management_db"
PORT=3001
NODE_ENV=development
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-in-production
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:3000

# Store Location (for Route Optimization fallback)
STORE_LATITUDE=12.9716
STORE_LONGITUDE=77.5946

# Optional: Layer 2 Maintenance Narrative
# OPENAI_API_KEY=sk-your-openai-api-key
# OPENAI_MODEL=gpt-4o-mini

# Frontend (prefix with NEXT_PUBLIC_ for client-side exposure)
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

---

## API Overview

All routes are prefixed with `/api/v1`.

| Prefix | Description | Access |
|---|---|---|
| `/auth` | Register, login, logout, refresh token, `/me` | Public / Any Auth |
| `/portal` | Profile and address management | Portal User |
| `/dashboard` | Aggregated KPI metrics | Admin |
| `/catalog` | Product listing with pricelist-driven pricing | Portal User |
| `/orders` | Self-service order creation and tracking | Portal User |
| `/products` | Product and variant management | Admin |
| `/pricelists` | Pricelist and price-item management | Admin |
| `/rental-periods` | Rental period configuration | Admin |
| `/late-fees` | Late fee rule management | Admin |
| `/quotation-templates` | Quotation template management | Admin |
| `/quotations` | Quotation creation, line management, confirm to order | Admin |
| `/pickups` | Pickup confirmation with checklist | Admin |
| `/returns` | Return inspection (Step 1) and deposit settlement (Step 2) | Admin |
| `/payments` | Payment record listing and status management | Admin |
| `/properties` | Admin alias for product/variant management | Admin |
| `/tenants` | Admin alias for portal user account management | Admin |
| `/leases` | Admin alias for rental order read/cancel | Admin |

> **Note:** `/properties`, `/tenants`, and `/leases` are admin-panel route aliases for Product, User, and RentalOrder respectively — not a separate feature domain.

---

## Project Structure

```
rental_management_system/
├── frontend/
│   └── src/
│       ├── app/
│       │   ├── (auth)/           # Login, Register pages
│       │   ├── (admin)/          # Dashboard, Orders, Quotations, Pickups, Returns, etc.
│       │   └── (portal)/         # Catalog, Cart, Checkout, My Orders, Profile
│       ├── components/
│       │   ├── ui/               # shadcn-style primitives (Button, Input, Badge, Dialog…)
│       │   ├── domain/           # DataTable, StatusBadge, FormField, KanbanBoard, Modal
│       │   ├── admin/            # Admin-specific composed components
│       │   └── portal/           # Portal-specific composed components (OrderCard, etc.)
│       ├── lib/                  # api.ts (base client + auto-refresh), portalApi.ts, validation.ts
│       ├── store/                # Zustand: authStore, cartStore
│       └── hooks/
│
├── backend/
│   └── src/
│       ├── modules/              # Feature modules (each: routes → controller → service → repository)
│       │   ├── auth/             products/  pricelists/  rental-periods/  late-fees/
│       │   ├── quotations/       quotation-templates/  orders/  payments/
│       │   ├── pickups/          returns/  catalog/  dashboard/
│       │   └── properties/       tenants/  leases/
│       ├── middleware/           # authenticate.ts, role.middleware.ts, errorHandler.ts
│       ├── lib/                  # prisma.ts (singleton), jwt.ts
│       └── config/               # env.ts (validated environment)
│
└── prisma/
    ├── schema.prisma             # ~30 models, full rental lifecycle
    ├── migrations/
    └── seed.ts                   # Demo data: admin + portal user, products, pricelists, orders
```

---

## Known Limitations / Next Steps

These are intentional scope decisions made for a 24-hour hackathon build, not unintentional omissions.

| Limitation | Engineering Context |
|---|---|
| **No live payment gateway** | `Payment` records are fully modelled (type, amount, status, transactionRef) and can be marked PAID/FAILED. Integration with Razorpay or Stripe is a drop-in addition to the existing `mockGateway()` call in `orders.service.ts`. |
| **No PDF invoice export** | Invoice data is completely modelled and generated at order creation (amounts, tax, status, invoice number). A PDF export layer (e.g., `pdfkit` or `puppeteer`) would consume the existing data without schema changes. |
| **Single-location stock** | Stock is tracked per `ProductVariant` globally. Multi-branch support would require a `Location` model and a `VariantLocationStock` join — the Prisma schema is structured to accommodate this extension. |
| **Two roles only (Admin + Portal User)** | Matches the problem statement's scope. A Vendor/Staff role is an additive change to `role.middleware.ts` and `UserRole` enum. |
| **No IoT tracking** | Treated as an explicit stretch goal from the problem statement; not part of the core 24-hour build. |

---

## License

MIT © 2026 — see [`LICENSE`](./LICENSE)

---

## Acknowledgements

Built for the **Odoo × Adamas University Hackathon 2026 — Grand Finale**.
