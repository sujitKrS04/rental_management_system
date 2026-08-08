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

// ── Error Handler (must be last) ───────────────────────────────────────────
app.use(errorHandler);

// ── Start Server ───────────────────────────────────────────────────────────
app.listen(env.PORT, () => {
  console.log(`🚀 Backend running on http://localhost:${env.PORT}`);
  console.log(`   Environment: ${env.NODE_ENV}`);
  console.log(`   API prefix:  ${API_PREFIX}`);
});

export { app };
