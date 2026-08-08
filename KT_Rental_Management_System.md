# Knowledge Transfer — Rental Management System
**Odoo x Adamas University Hackathon 2026 — Grand Finale**
Finale window: Aug 8–9, 2026 (24-hour build, submission deadline Aug 9, 10 AM)
Repo: `rental_management_system`

Paste this whole file into a new chat to resume exactly where this one left off.

---

## 1. Context

Two problem statements were offered at the finale: **Carpooling Platform** and **Rental Management System**. We chose **Rental Management System**.

**Why:** The Excalidraw mockup for this PS closely mirrors Odoo's own real Rental/Sales app (kanban order states, quotation→sale order→invoice lifecycle, pricelists, taxes). Since Odoo is running and hiring from this hackathon, nailing that exact business-logic pattern is a stronger hiring signal than a generic carpooling marketplace app. Carpooling's hard parts (live GPS, chat/call, wallet) are mostly SDK-integration work; Rental Management's hard parts (state machine, deposit lifecycle, configurable late fees) are real data-modeling and architecture problems — better showcase for a Postgres/Prisma-heavy stack.

**Source of truth:** The PDF problem statement is authoritative. The Excalidraw file is an *example only* — not to be treated as spec. Everything built below is derived strictly from the PDF text (see full PDF content pasted in section 7 if needed for reference in the new chat).

---

## 2. Hard constraints (given by user, non-negotiable)

- Strictly **24 hours**
- **Code quality over feature count**
- **Great UX**, not just functional UI
- **No BaaS** (no Supabase/Firebase/etc.) — self-hosted, local data handling only
- **Robust, scalable, well-architected** — proper separation of concerns
- **Reusable components** wherever possible
- Build the **full core PDF spec, excluding only the explicitly-labeled "Bonus Ideas" section** of the PDF. Bonus items (predictive maintenance, smart route optimization, IoT tracking, QR/barcode scanning as a feature, customizable dashboard widgets) are stretch goals only if time remains before the Aug 9, 10 AM deadline.

## 3. Roles (per PDF — do NOT add a vendor role, that only appears in Excalidraw)

- **Admin** — manages products, pricelists, rental periods, org settings, quotations, invoices, pickup/return, deposits, late fees.
- **Portal User (Client)** — browses, books, pays, manages own profile/address/orders. Portal users do **not** self-handle pickup/return — that is always admin-executed (see section 5).

## 4. Tech stack (decided)

**Frontend:** Next.js 14 (App Router) + TypeScript, Tailwind CSS + shadcn/ui, Zustand (cart/auth state), React Hook Form + Zod.
**Backend:** Node.js + Express + TypeScript, layered architecture (routes → controllers → services → repository/Prisma).
**Database:** PostgreSQL + Prisma ORM, self-hosted via Docker (or Neon/Railway hosting — not BaaS, just hosting your own schema).
**Auth:** Self-built JWT (access + refresh tokens), no NextAuth/Clerk.
**PDF invoices:** `pdf-lib` or `puppeteer` (headless HTML→PDF).
**Late fee calc:** computed on-read / finalized on-return — no cron job needed.
**Deployment (optional):** Vercel (frontend) + Railway/Render (backend+DB).

Rationale: familiarity over novelty — this is the stack the team has shipped with in prior hackathons (MAAD, HRMS finalist stack, etc.), so no time lost learning new tools under the 24h clock.

## 5. Core business flow (validated against schema — see section 6)

Two order-creation entry paths converge into one shared fulfillment path:

**Entry path A — Portal self-checkout:** sign up/in → browse products → select product + rental period + pricelist → cart → checkout (shipping address OR store pickup) → `RentalOrder` created directly (no `Quotation` involved) → payment + security deposit collected together → `Invoice` generated → download.

**Entry path B — Admin offline/in-store:** admin signs in → (optionally configures pricelists/periods/late-fee rules) → walk-in client arrives → admin creates `Quotation` (optionally via `QuotationTemplate`) → admin confirms it on the spot → `Quotation.status → CONFIRMED` → `RentalOrder` created with `quotationId` back-reference → payment + deposit collected → `Invoice` generated.

**Shared fulfillment path (both entry paths converge here — admin-executed regardless of order origin):**
1. **Pickup day** — admin scans barcode/QR, confirms pickup checklist → `Pickup` + `PickupChecklistItem` updated, `StockMovement` (negative), `RentalOrder.status → PICKED_UP`.
2. **Return day** — admin inspects product/condition/damage → `POST /returns` creates a `Return` record (`isLate` computed), **no refund happens yet** — status stays pending review.
3. **Manual settle (admin-triggered, separate step)** — admin reviews the inspection, then explicitly triggers `POST /returns/:id/settle`:
   - **On-time** → `SecurityDeposit.status → REFUNDED`, `refundedAmount = amountHeld`, full refund via payment gateway.
   - **Late** → `LateFeeCharge` computed via matching `LateFeeRule` (capped by `maxLateFee`) → `SecurityDeposit.status → PARTIALLY_DEDUCTED`, remainder refunded.
   - Either way → `RentalOrder.status → RETURNED` or `LATE_RETURNED`, `StockMovement` (positive).

**Key architectural decision:** pickup and return are **never self-service for the portal user** — the PDF explicitly makes "pickup and return of the Rental Products" an admin responsibility, and states the customer physically visits the store where admin does the check. Portal user's role in this leg is just "arrives at store" / "receives receipt" — all backend writes are admin-authenticated (`role.middleware.ts` must guard `/pickups/*` and `/returns/*` routes as admin-only, even when the order's `customerId` is a portal user).

`RentalOrder.handledById` (admin, nullable) is intentionally separate from `RentalOrder.customerId` (portal user or walk-in) — this is what makes one order have a different customer than the staff member who processed its pickup/return.

## 6. Two open decisions — NOT yet resolved, decide before building the settle endpoint

1. **Invoice ↔ late fee linkage.** The PDF lists "automatic invoice generation" under the Late Return Fee section, which may mean the invoice should update/regenerate to reflect a late fee after return — not just at order confirmation. Current schema has `Invoice` 1:1 with `RentalOrder`, generated at confirmation time, with no automatic link to `LateFeeCharge`. Decide: does `Invoice.totalAmount` get updated when a late fee is charged, or does a late fee only live on `SecurityDeposit`/`LateFeeCharge`?
2. **Deposit history writes.** The PDF requires "maintain complete deposit history." The service layer must write a `DepositHistoryEntry` row (action: `HELD` / `DEDUCTED` / `REFUNDED`) at deposit creation and at every settle — this isn't automatic from the schema alone, must be explicit in the settle service function, ideally in the same DB transaction as the `SecurityDeposit` status update.

## 7. Prisma schema (finalized — paste directly into `backend/prisma/schema.prisma`)

Traceability note: every model/field below maps to a specific PDF line — no vendor role, no coupon codes, no forgot-password flow, no product-category dropdown, nothing invented beyond the PDF text.

```prisma
// ============================================================================
// Rental Management System — Prisma Schema
// Derived strictly from the Problem Statement PDF (Odoo x Adamas Hackathon 2026)
// Every model/field below is traceable to a specific PDF requirement.
// ============================================================================

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ============================================================================
// ENUMS
// ============================================================================

// PDF §User Role: "Admin" vs §4 "Client/Portal User"
enum UserRole {
  ADMIN
  PORTAL_USER
}

// PDF §Admin: "Security Deposits are collected as fixed amount or percentage-based"
enum DepositType {
  FIXED
  PERCENTAGE
}

// PDF §2 Security Deposit Management: "Track deposit payment status ... hold
// deposits until products are successfully returned ... refunded / deducted"
enum DepositStatus {
  HELD
  REFUNDED
  PARTIALLY_DEDUCTED
}

// PDF §3 Late Return Fee Management: "Hourly, daily, weekly, or monthly
// late fee calculation"
enum LateFeeUnit {
  HOURLY
  DAILY
  WEEKLY
  MONTHLY
}

// PDF §3 Application Workflow (Client & Admin flows): quotation -> confirmed
// -> invoice -> payment -> pickup -> return
enum QuotationStatus {
  DRAFT
  SENT
  CONFIRMED
  CANCELLED
}

// PDF: "Add the shipping details or select to collect the product from the store"
enum DeliveryMethod {
  SHIPPING
  STORE_PICKUP
}

// PDF workflow: order created -> confirmed -> invoiced -> picked up -> returned
// (late or on-time) -> cancelled (edge case, referenced implicitly by
// "Deposit history" needing a terminal cancelled state)
enum RentalOrderStatus {
  CONFIRMED
  INVOICED
  PICKED_UP
  RETURNED
  LATE_RETURNED
  CANCELLED
}

// PDF: "Provide payment information" / "make the payment with the security deposit"
enum PaymentType {
  RENTAL_PAYMENT
  SECURITY_DEPOSIT
}

enum PaymentStatus {
  PENDING
  PAID
  REFUNDED
  PARTIALLY_REFUNDED
  FAILED
}

// PDF §5 Price & Attributes: "Create product Variants like Brand,
// Manufacturer, Color, Size"
enum AttributeName {
  BRAND
  MANUFACTURER
  COLOR
  SIZE
}

// PDF §4 Pickup & Return Management -> Invoice: "Automatic invoice generation"
enum InvoiceStatus {
  DRAFT
  GENERATED
  PAID
}

// PDF §4 Return: "Damage reporting ... Repair workflow initiation when required"
enum RepairStatus {
  NOT_REQUIRED
  PENDING
  IN_PROGRESS
  COMPLETED
}

// ============================================================================
// USERS & PROFILE
// PDF §Authentication: "Portal user Login / New User Registration / Profile
// Creation" + §4 "Register and manage their profile" + "profile image"
// ============================================================================

model User {
  id           String   @id @default(uuid())
  firstName    String
  lastName     String
  email        String   @unique
  passwordHash String
  profileImage String? // PDF: "profile & profile image"
  role         UserRole @default(PORTAL_USER)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  // Portal user side (PDF §4: manage addresses, orders, payments)
  addresses      Address[]
  rentalOrders   RentalOrder[]     @relation("CustomerOrders")
  quotations     Quotation[]       @relation("CustomerQuotations")
  payments       Payment[]
  notifications  Notification[]

  // Admin side (PDF: "admin will create the quotation" / "confirm the
  // quotations and create the invoice")
  quotationsCreated Quotation[]   @relation("AdminCreatedQuotations")
  ordersHandled     RentalOrder[] @relation("AdminHandledOrders")

  @@index([email])
}

// PDF §4: "Add delivery address" — customer shipping addresses
model Address {
  id         String   @id @default(uuid())
  userId     String
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  line1      String
  line2      String?
  city       String
  state      String
  postalCode String
  country    String
  phone      String
  isDefault  Boolean  @default(false)
  createdAt  DateTime @default(now())

  rentalOrders RentalOrder[]

  @@index([userId])
}

// ============================================================================
// ORG-WIDE CONFIGURATION
// PDF §Admin Responsibilities: "Configuration organization-specific Rental
// settings" + "Maintain pricelist, Late fees, Deposit amount, pickup and
// return of the Rental Products"
// ============================================================================

model RentalSettings {
  id                    String       @id @default(uuid())
  defaultDepositType    DepositType  @default(PERCENTAGE)
  defaultDepositValue   Decimal      @db.Decimal(10, 2) // fixed amount OR percentage value
  defaultPriceListId    String?
  defaultPriceList      PriceList?   @relation(fields: [defaultPriceListId], references: [id])
  defaultLateFeeRuleId  String?
  defaultLateFeeRule    LateFeeRule? @relation(fields: [defaultLateFeeRuleId], references: [id])
  updatedAt             DateTime     @updatedAt
}

// ============================================================================
// PRODUCT CATALOG
// PDF §Admin: "Creating products & Pricelist" + §5 "Create product Variants
// like Brand, Manufacturer, Color, Size"
// ============================================================================

model Product {
  id          String   @id @default(uuid())
  name        String
  description String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  variants       ProductVariant[]
  priceListItems PriceListItem[]

  @@index([name])
}

model Attribute {
  id     String         @id @default(uuid())
  name   AttributeName  @unique // Brand, Manufacturer, Color, Size
  values AttributeValue[]
}

model AttributeValue {
  id          String    @id @default(uuid())
  attributeId String
  attribute   Attribute @relation(fields: [attributeId], references: [id], onDelete: Cascade)
  value       String

  variantLinks VariantAttributeValue[]

  @@unique([attributeId, value])
}

// PDF: pickup uses "Barcode or QR code scanning" -> variant carries the
// scannable identifier; stock is tracked per variant (§4 "Automatic stock
// updates")
model ProductVariant {
  id            String   @id @default(uuid())
  productId     String
  product       Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  sku           String   @unique
  barcode       String?  @unique
  stockQuantity Int      @default(0)
  createdAt     DateTime @default(now())

  attributeValues VariantAttributeValue[]
  quotationLines  QuotationLine[]
  orderLines      RentalOrderLine[]
  priceListItems  PriceListItem[]
  stockMovements  StockMovement[]

  @@index([productId])
}

model VariantAttributeValue {
  id               String         @id @default(uuid())
  variantId        String
  variant          ProductVariant @relation(fields: [variantId], references: [id], onDelete: Cascade)
  attributeValueId String
  attributeValue   AttributeValue @relation(fields: [attributeValueId], references: [id], onDelete: Cascade)

  @@unique([variantId, attributeValueId])
}

// PDF §Admin: "Creating rental period"
model RentalPeriod {
  id        String   @id @default(uuid())
  name      String   // e.g. "Daily", "Weekly", "Monthly"
  unit      LateFeeUnit
  duration  Int      // number of units per period (e.g. 1 day, 7 days)
  createdAt DateTime @default(now())

  quotationLines QuotationLine[]
  orderLines     RentalOrderLine[]
  priceListItems PriceListItem[]
}

// PDF §5 Price & Attributes: "one default pricelist ... multiple pricelists
// as required ... some pricelists are for specific time period"
model PriceList {
  id        String    @id @default(uuid())
  name      String
  isDefault Boolean   @default(false)
  validFrom DateTime?
  validTo   DateTime?
  createdAt DateTime  @default(now())

  items           PriceListItem[]
  settingsDefault RentalSettings[]

  @@index([isDefault])
}

model PriceListItem {
  id             String         @id @default(uuid())
  priceListId    String
  priceList      PriceList      @relation(fields: [priceListId], references: [id], onDelete: Cascade)
  productId      String
  product        Product        @relation(fields: [productId], references: [id], onDelete: Cascade)
  variantId      String?
  variant        ProductVariant? @relation(fields: [variantId], references: [id])
  rentalPeriodId String
  rentalPeriod   RentalPeriod   @relation(fields: [rentalPeriodId], references: [id])
  pricePerUnit   Decimal        @db.Decimal(10, 2)

  @@unique([priceListId, productId, variantId, rentalPeriodId])
}

// ============================================================================
// QUOTATIONS
// PDF §Client/Portal User: "the admin will create the quotation and if the
// client wants to rent it on the spot, the admin will confirm the quotations
// and create the invoice" + §Admin: "Create Quotation Template and Header &
// Footer for Quotation to send to the client"
// ============================================================================

model QuotationTemplate {
  id            String   @id @default(uuid())
  name          String
  headerContent String
  footerContent String
  createdAt     DateTime @default(now())

  quotations Quotation[]
}

model Quotation {
  id            String            @id @default(uuid())
  quotationNo   String            @unique
  customerId    String
  customer      User              @relation("CustomerQuotations", fields: [customerId], references: [id])
  createdById   String
  createdBy     User              @relation("AdminCreatedQuotations", fields: [createdById], references: [id])
  templateId    String?
  template      QuotationTemplate? @relation(fields: [templateId], references: [id])
  status        QuotationStatus   @default(DRAFT)
  validUntil    DateTime?
  createdAt     DateTime          @default(now())
  updatedAt     DateTime          @updatedAt

  lines       QuotationLine[]
  rentalOrder RentalOrder?

  @@index([customerId])
  @@index([status])
}

model QuotationLine {
  id             String         @id @default(uuid())
  quotationId    String
  quotation      Quotation      @relation(fields: [quotationId], references: [id], onDelete: Cascade)
  variantId      String
  variant        ProductVariant @relation(fields: [variantId], references: [id])
  rentalPeriodId String
  rentalPeriod   RentalPeriod   @relation(fields: [rentalPeriodId], references: [id])
  quantity       Int
  unitPrice      Decimal        @db.Decimal(10, 2)
  startDate      DateTime
  endDate        DateTime
  lineTotal      Decimal        @db.Decimal(10, 2)

  @@index([quotationId])
}

// ============================================================================
// RENTAL ORDERS
// PDF workflow (Client): browse -> select product & period -> cart -> ship or
// store pickup -> pay + deposit -> invoice download
// PDF workflow (Admin): confirm quotation -> create invoice -> collect
// payment + deposit -> check return -> settle deposit
// ============================================================================

model RentalOrder {
  id             String             @id @default(uuid())
  orderNo        String             @unique
  quotationId    String?            @unique
  quotation      Quotation?         @relation(fields: [quotationId], references: [id])
  customerId     String
  customer       User               @relation("CustomerOrders", fields: [customerId], references: [id])
  handledById    String?
  handledBy      User?              @relation("AdminHandledOrders", fields: [handledById], references: [id])
  status         RentalOrderStatus  @default(CONFIRMED)
  deliveryMethod DeliveryMethod
  shippingAddressId String?
  shippingAddress Address?          @relation(fields: [shippingAddressId], references: [id])
  subtotal       Decimal            @db.Decimal(10, 2)
  taxAmount      Decimal            @db.Decimal(10, 2)
  totalAmount    Decimal            @db.Decimal(10, 2)
  createdAt      DateTime           @default(now())
  updatedAt      DateTime           @updatedAt

  lines           RentalOrderLine[]
  payments        Payment[]
  securityDeposit SecurityDeposit?
  invoice         Invoice?
  pickup          Pickup?
  productReturn   Return?
  lateFeeCharges  LateFeeCharge[]

  @@index([customerId])
  @@index([status])
}

model RentalOrderLine {
  id             String         @id @default(uuid())
  orderId        String
  order          RentalOrder    @relation(fields: [orderId], references: [id], onDelete: Cascade)
  variantId      String
  variant        ProductVariant @relation(fields: [variantId], references: [id])
  rentalPeriodId String
  rentalPeriod   RentalPeriod   @relation(fields: [rentalPeriodId], references: [id])
  quantity       Int
  unitPrice      Decimal        @db.Decimal(10, 2)
  startDate      DateTime
  endDate        DateTime
  lineTotal      Decimal        @db.Decimal(10, 2)

  @@index([orderId])
}

// ============================================================================
// PAYMENTS & SECURITY DEPOSIT
// PDF: "Add payment related information and make the payment with the
// security deposit" + §2 Security Deposit Management
// ============================================================================

model Payment {
  id            String        @id @default(uuid())
  orderId       String
  order         RentalOrder   @relation(fields: [orderId], references: [id], onDelete: Cascade)
  userId        String
  user          User          @relation(fields: [userId], references: [id])
  type          PaymentType
  amount        Decimal       @db.Decimal(10, 2)
  status        PaymentStatus @default(PENDING)
  method        String        // e.g. card, UPI — PDF only says "payment information", method left generic
  transactionRef String?
  paidAt        DateTime?
  createdAt     DateTime      @default(now())

  @@index([orderId])
  @@index([status])
}

// PDF §2: "fixed amount or percentage-based ... hold deposits until returned
// ... on-time = full refund ... late = penalty deducted, rest refunded ...
// maintain complete deposit history"
model SecurityDeposit {
  id              String        @id @default(uuid())
  orderId         String        @unique
  order           RentalOrder   @relation(fields: [orderId], references: [id], onDelete: Cascade)
  depositType     DepositType
  amountHeld      Decimal       @db.Decimal(10, 2)
  status          DepositStatus @default(HELD)
  deductedAmount  Decimal       @default(0) @db.Decimal(10, 2)
  refundedAmount  Decimal       @default(0) @db.Decimal(10, 2)
  heldAt          DateTime      @default(now())
  settledAt       DateTime?

  history DepositHistoryEntry[]
}

// PDF §2: "Maintain complete deposit history"
model DepositHistoryEntry {
  id                String          @id @default(uuid())
  securityDepositId String
  securityDeposit   SecurityDeposit @relation(fields: [securityDepositId], references: [id], onDelete: Cascade)
  action            String          // HELD | DEDUCTED | REFUNDED
  amount            Decimal         @db.Decimal(10, 2)
  note              String?
  createdAt         DateTime        @default(now())

  @@index([securityDepositId])
}

// ============================================================================
// LATE FEES
// PDF §3 Late Return Fee Management: configurable rules, hourly/daily/weekly/
// monthly, grace period, max cap, auto invoice generation
// ============================================================================

model LateFeeRule {
  id            String      @id @default(uuid())
  name          String
  unit          LateFeeUnit
  ratePerUnit   Decimal     @db.Decimal(10, 2)
  gracePeriod   Int         @default(0) // in the same unit as `unit`
  maxLateFee    Decimal?    @db.Decimal(10, 2)
  createdAt     DateTime    @default(now())

  charges        LateFeeCharge[]
  settingsDefault RentalSettings[]
}

model LateFeeCharge {
  id               String      @id @default(uuid())
  orderId          String
  order            RentalOrder @relation(fields: [orderId], references: [id], onDelete: Cascade)
  lateFeeRuleId    String
  lateFeeRule      LateFeeRule @relation(fields: [lateFeeRuleId], references: [id])
  lateUnitsElapsed Int
  calculatedAmount Decimal     @db.Decimal(10, 2)
  cappedAmount     Decimal     @db.Decimal(10, 2) // after applying maxLateFee
  appliedAt        DateTime    @default(now())

  @@index([orderId])
}

// ============================================================================
// INVOICE
// PDF: "download the invoice from the portal" + §3 "Automatic invoice
// generation"
// ============================================================================

model Invoice {
  id            String        @id @default(uuid())
  invoiceNo     String        @unique
  orderId       String        @unique
  order         RentalOrder   @relation(fields: [orderId], references: [id], onDelete: Cascade)
  subtotal      Decimal       @db.Decimal(10, 2)
  taxAmount     Decimal       @db.Decimal(10, 2)
  totalAmount   Decimal       @db.Decimal(10, 2)
  status        InvoiceStatus @default(DRAFT)
  pdfUrl        String?
  issuedAt      DateTime?
  createdAt     DateTime      @default(now())
}

// ============================================================================
// PICKUP & RETURN
// PDF §4 Pickup & Return Management
// ============================================================================

// PDF Pickup: "Daily pickup schedule, route/sequence planning, pickup
// confirmation, customer notifications, barcode/QR scanning, pickup checklist"
model Pickup {
  id                String   @id @default(uuid())
  orderId           String   @unique
  order             RentalOrder @relation(fields: [orderId], references: [id], onDelete: Cascade)
  scheduledDate     DateTime
  sequenceNo        Int?     // route/sequence planning
  confirmedAt       DateTime?
  notificationSent  Boolean  @default(false)
  createdAt         DateTime @default(now())

  checklistItems PickupChecklistItem[]
}

model PickupChecklistItem {
  id          String   @id @default(uuid())
  pickupId    String
  pickup      Pickup   @relation(fields: [pickupId], references: [id], onDelete: Cascade)
  description String
  isChecked   Boolean  @default(false)
}

// PDF Return: "daily return schedule, product condition inspection, damage
// reporting, missing accessories verification, return confirmation,
// automatic stock updates, deposit settlement, late fee calculation, repair
// workflow initiation when required"
model Return {
  id                     String       @id @default(uuid())
  orderId                String       @unique
  order                  RentalOrder  @relation(fields: [orderId], references: [id], onDelete: Cascade)
  scheduledDate          DateTime
  actualReturnDate       DateTime?
  isLate                 Boolean      @default(false)
  conditionInspectionNote String?
  damageReported         Boolean      @default(false)
  damageDescription      String?
  missingAccessoriesNote String?
  repairStatus           RepairStatus @default(NOT_REQUIRED)
  confirmedAt            DateTime?
  createdAt              DateTime     @default(now())
}

// PDF Return: "Automatic stock updates" — audit trail of stock changes
model StockMovement {
  id         String         @id @default(uuid())
  variantId  String
  variant    ProductVariant @relation(fields: [variantId], references: [id], onDelete: Cascade)
  change     Int            // negative on pickup, positive on return
  reason     String         // e.g. "PICKUP", "RETURN"
  occurredAt DateTime       @default(now())

  @@index([variantId])
}

// ============================================================================
// NOTIFICATIONS
// PDF Pickup: "Customer notifications"
// ============================================================================

model Notification {
  id        String   @id @default(uuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  message   String
  isRead    Boolean  @default(false)
  createdAt DateTime @default(now())

  @@index([userId])
}
```

## 8. Folder architecture (finalized)


## Backend (Node.js + Express + TypeScript)

Layered architecture: `routes -> controllers -> services -> repositories (Prisma)`.
Feature-based modules so each domain area is self-contained and easy to parallelize across team members.

```
backend/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts                  # default pricelist, rental periods, late fee rule, admin user
├── src/
│   ├── config/
│   │   ├── env.ts                # validated env vars (zod)
│   │   └── constants.ts
│   ├── lib/
│   │   └── prisma.ts             # singleton PrismaClient instance
│   ├── middlewares/
│   │   ├── auth.middleware.ts    # JWT verification
│   │   ├── role.middleware.ts    # ADMIN / PORTAL_USER guard
│   │   ├── validate.middleware.ts# zod request validation
│   │   └── error.middleware.ts   # centralized error handler
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── auth.routes.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   └── auth.validation.ts
│   │   ├── users/
│   │   ├── products/              # Product, ProductVariant, Attribute
│   │   ├── pricelists/            # PriceList, PriceListItem
│   │   ├── rental-periods/
│   │   ├── quotations/            # Quotation, QuotationLine, QuotationTemplate
│   │   ├── orders/                # RentalOrder, RentalOrderLine
│   │   ├── payments/
│   │   ├── deposits/              # SecurityDeposit, DepositHistoryEntry
│   │   ├── late-fees/             # LateFeeRule, LateFeeCharge
│   │   ├── invoices/
│   │   ├── pickups/
│   │   ├── returns/
│   │   ├── dashboard/             # aggregation queries only, no own tables
│   │   └── notifications/
│   │   └── each module follows: *.routes.ts / *.controller.ts / *.service.ts / *.validation.ts
│   ├── utils/
│   │   ├── jwt.ts
│   │   ├── apiResponse.ts        # consistent { success, data, error } shape
│   │   └── dateUtils.ts          # late-fee unit calculations
│   ├── types/
│   │   └── express.d.ts          # req.user typing
│   ├── app.ts                    # express app, middleware wiring
│   └── server.ts                 # entrypoint
├── tests/
├── .env.example
├── package.json
└── tsconfig.json
```

**Why feature-based, not layer-based (routes/ controllers/ services/ as top folders):** with a tight 24h window and multiple people, feature folders let each person own a vertical slice (e.g. one dev owns `orders/` end-to-end) without merge conflicts across shared top-level folders.

---

## Frontend (Next.js 14 App Router + TypeScript + Tailwind + shadcn/ui)

Route groups separate portal and admin surfaces cleanly; `components/ui` are pure shadcn primitives, `components/shared` are your own reusable composites.

```
frontend/
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   └── register/page.tsx
│   │   ├── (portal)/
│   │   │   ├── layout.tsx
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── products/page.tsx
│   │   │   ├── products/[id]/page.tsx
│   │   │   ├── cart/page.tsx
│   │   │   ├── orders/page.tsx
│   │   │   ├── orders/[id]/page.tsx
│   │   │   ├── addresses/page.tsx
│   │   │   └── profile/page.tsx
│   │   ├── (admin)/
│   │   │   ├── layout.tsx
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── products/page.tsx
│   │   │   ├── pricelists/page.tsx
│   │   │   ├── rental-periods/page.tsx
│   │   │   ├── quotations/page.tsx
│   │   │   ├── quotations/[id]/page.tsx
│   │   │   ├── orders/page.tsx
│   │   │   ├── orders/[id]/page.tsx
│   │   │   ├── pickups/page.tsx
│   │   │   ├── returns/page.tsx
│   │   │   └── settings/page.tsx
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── ui/                   # shadcn primitives only — button, input, dialog, select...
│   │   ├── shared/                # your reusable composites
│   │   │   ├── DataTable.tsx
│   │   │   ├── StatusBadge.tsx
│   │   │   ├── KanbanBoard.tsx
│   │   │   ├── FormField.tsx
│   │   │   ├── Pagination.tsx
│   │   │   └── EmptyState.tsx
│   │   └── layouts/
│   │       ├── AdminSidebar.tsx
│   │       ├── PortalNavbar.tsx
│   │       └── DashboardShell.tsx
│   ├── features/                  # feature-scoped logic, mirrors backend modules
│   │   ├── products/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   ├── api.ts             # fetch calls to backend
│   │   │   └── types.ts
│   │   ├── quotations/
│   │   ├── orders/
│   │   ├── deposits/
│   │   ├── late-fees/
│   │   ├── pickups/
│   │   ├── returns/
│   │   └── dashboard/
│   ├── lib/
│   │   ├── api-client.ts          # base fetch/axios wrapper, attaches JWT
│   │   └── utils.ts
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   └── useDebounce.ts
│   ├── store/
│   │   ├── authStore.ts           # zustand
│   │   └── cartStore.ts
│   └── types/
│       └── api.ts                 # types mirroring backend DTOs
├── public/
├── .env.local.example
├── tailwind.config.ts
├── package.json
└── tsconfig.json
```

**Why `features/` alongside `components/`:** `components/` holds dumb, reusable UI; `features/` holds domain logic (data fetching, state, feature-specific components). Keeps `DataTable` reusable across Orders, Products, and Quotations screens instead of three near-duplicate tables.

---

## Database

Lives inside `backend/prisma/` (Prisma colocates schema with the service that owns it) — but conceptually:

```
db/
├── schema.prisma        # the schema we finalized
├── migrations/           # auto-generated by `prisma migrate dev`
└── seed.ts               # seeds: default RentalSettings, default PriceList,
                           # a few RentalPeriods (Daily/Weekly/Monthly),
                           # one LateFeeRule, one Admin user for demo login
```

**Setup commands:**
```bash
npx prisma migrate dev --name init
npx prisma db seed
npx prisma studio          # visual DB browser — useful for live demo/debugging
```

Run Postgres locally via Docker so there's no external BaaS dependency:
```bash
docker run --name rms-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=rental_management -p 5432:5432 -d postgres:16
```

## 9. Sequence flows (already designed — describe to new Claude instance if diagrams needed again)

**Portal user flow:** sign up/in → browse (GET /products) → checkout (POST /orders creates RentalOrder + RentalOrderLine + SecurityDeposit HELD, charges via payment gateway, creates Payment + Invoice) → pickup day (admin-executed: scan barcode, POST /pickups/confirm, StockMovement negative, order → PICKED_UP) → return day (admin-executed: POST /returns creates Return record with isLate computed, pending) → admin reviews and triggers POST /returns/:id/settle (on-time: full refund; late: LateFeeCharge computed, partial deduction, remainder refunded) → order → RETURNED/LATE_RETURNED.

**Admin flow:** sign in → configure pricelists/rental periods/late-fee rules → walk-in client → create Quotation (POST /quotations, DRAFT) → confirm on the spot (PATCH /quotations/:id/confirm → Quotation CONFIRMED, RentalOrder created) → collect payment + deposit (POST /payments, charge via gateway, create Payment + SecurityDeposit HELD + Invoice) → same shared pickup/return/settle path as above.

Both flows are identical from the `RentalOrder` creation point onward — only how the order gets created differs (direct portal checkout vs. quotation confirmation).

## 10. Immediate next steps (pick up here in the new chat)

- [ ] Decide the two open items in section 6 before writing the returns/settle service
- [ ] Run `npx prisma migrate dev --name init` against the schema in section 7
- [ ] Write `prisma/seed.ts` — seed: default `RentalSettings`, one default `PriceList`, a few `RentalPeriod`s (Daily/Weekly/Monthly), one `LateFeeRule`, one admin `User` for demo login
- [ ] Scaffold backend module folders per section 8, starting with `auth/` and `orders/` (spine of the app)
- [ ] Scaffold frontend route groups `(auth)`, `(portal)`, `(admin)` per section 8
- [ ] Build `components/shared/DataTable.tsx`, `StatusBadge.tsx` early — reused across Orders/Products/Quotations screens
- [ ] API contract: `/pickups/*` and `/returns/*` must be admin-role-guarded regardless of order's customer
- [ ] Team should split work along module boundaries (one dev = one feature folder, front+back) to avoid merge conflicts under the 24h clock
