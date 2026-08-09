import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { authRouter } from './modules/auth/auth.routes';
import { dashboardRouter } from './modules/dashboard/dashboard.routes';
import { propertiesRouter } from './modules/properties/properties.routes';
import { tenantsRouter } from './modules/tenants/tenants.routes';
import { leasesRouter } from './modules/leases/leases.routes';
import { paymentsRouter } from './modules/payments/payments.routes';
// Phase 3 — Admin Configuration
import { productsRouter } from './modules/products/products.routes';
import { pricelistsRouter } from './modules/pricelists/pricelists.routes';
import { rentalPeriodsRouter } from './modules/rental-periods/rental-periods.routes';
import { lateFeesRouter } from './modules/late-fees/late-fees.routes';
import { quotationTemplatesRouter } from './modules/quotation-templates/quotation-templates.routes';
// Phase 4 — Portal Booking Flow
import catalogRouter from './modules/catalog/catalog.routes';
import ordersRouter from './modules/orders/orders.routes';
// Phase 5 — Admin Quotation Flow
import quotationsRouter from './modules/quotations/quotations.routes';
// Phase 6 — Pickup Module
import pickupsRouter from './modules/pickups/pickups.routes';
// Phase 7 — Return & Settle Module
import returnsRouter from './modules/returns/returns.routes';
// Phase 9 — Portal User Account Management
import profileRouter from './modules/auth/profile.routes';
// Phase 11 — Repairs Module
import repairsRouter from './modules/repairs/repairs.routes';
// Bonus — Predictive Maintenance Suggestions
import maintenanceRouter from './modules/maintenance/maintenance.routes';
// Bonus — Rental Scheduler Calendar
import { scheduleRouter } from './modules/schedule/schedule.routes';

const app = express();

// ── Middleware ─────────────────────────────────────────────────────────────
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Health check ───────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── API Routes ─────────────────────────────────────────────────────────────
const API_PREFIX = '/api/v1';

app.use(`${API_PREFIX}/auth`, authRouter);
app.use(`${API_PREFIX}/dashboard`, dashboardRouter);
app.use(`${API_PREFIX}/properties`, propertiesRouter);
app.use(`${API_PREFIX}/tenants`, tenantsRouter);
app.use(`${API_PREFIX}/leases`, leasesRouter);
app.use(`${API_PREFIX}/payments`, paymentsRouter);
// Phase 3 — Admin Configuration
app.use(`${API_PREFIX}/products`, productsRouter);
app.use(`${API_PREFIX}/pricelists`, pricelistsRouter);
app.use(`${API_PREFIX}/rental-periods`, rentalPeriodsRouter);
app.use(`${API_PREFIX}/late-fees`, lateFeesRouter);
app.use(`${API_PREFIX}/quotation-templates`, quotationTemplatesRouter);
// Phase 4 — Portal Booking Flow
app.use(`${API_PREFIX}/catalog`, catalogRouter);
app.use(`${API_PREFIX}/orders`, ordersRouter);
// Phase 5 — Admin Quotation Flow
app.use(`${API_PREFIX}/quotations`, quotationsRouter);
// Phase 6 — Pickup Module
app.use(`${API_PREFIX}/pickups`, pickupsRouter);
// Phase 7 — Return & Settle Module
app.use(`${API_PREFIX}/returns`, returnsRouter);
// Phase 9 — Portal User Account Management
app.use(`${API_PREFIX}/portal`, profileRouter);
// Phase 11 — Repairs Module
app.use(`${API_PREFIX}/repairs`, repairsRouter);
// Bonus — Predictive Maintenance Suggestions
app.use(`${API_PREFIX}/maintenance`, maintenanceRouter);
// Bonus — Rental Scheduler Calendar
app.use(`${API_PREFIX}/schedule`, scheduleRouter);

// ── Error Handler (must be last) ───────────────────────────────────────────
app.use(errorHandler);

// ── Start Server ───────────────────────────────────────────────────────────
app.listen(env.PORT, () => {
  console.log(`🚀 Backend running on http://localhost:${env.PORT}`);
  console.log(`   Environment: ${env.NODE_ENV}`);
  console.log(`   API prefix:  ${API_PREFIX}`);
});

// ── Process-level safety net ───────────────────────────────────────────────
// Prevents silent crashes from unhandled promise rejections during demo.
process.on('unhandledRejection', (reason: unknown) => {
  console.error('[UnhandledRejection]', reason);
  // Do NOT exit in dev — let the server keep running and show the error
});

process.on('uncaughtException', (err: Error) => {
  console.error('[UncaughtException]', err.message, err.stack);
  // Exit so nodemon/pm2 can restart cleanly
  process.exit(1);
});

export { app };
