import { Router } from 'express';
import { DashboardController } from './dashboard.controller';
import { authenticate } from '../../middleware/authenticate';
import { adminOnly } from '../../middleware/role.middleware';

const controller = new DashboardController();
export const dashboardRouter = Router();

dashboardRouter.use(authenticate, adminOnly);
// Phase 8: /dashboard/metrics — single endpoint, all aggregation queries
dashboardRouter.get('/metrics', (req, res, next) => controller.getMetrics(req, res, next));
// Keep /stats as alias so the existing frontend page.tsx continues to work during transition
dashboardRouter.get('/stats', (req, res, next) => controller.getMetrics(req, res, next));
