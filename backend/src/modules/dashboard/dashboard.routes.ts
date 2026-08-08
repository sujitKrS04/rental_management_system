import { Router } from 'express';
import { DashboardController } from './dashboard.controller';
import { authenticate } from '../../middleware/authenticate';
import { adminOnly } from '../../middleware/role.middleware';

const controller = new DashboardController();
export const dashboardRouter = Router();

dashboardRouter.use(authenticate, adminOnly);
dashboardRouter.get('/stats', (req, res, next) => controller.getStats(req, res, next));
