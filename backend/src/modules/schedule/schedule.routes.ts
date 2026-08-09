import { Router, Request, Response, NextFunction } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { adminOnly } from '../../middleware/role.middleware';
import { getScheduleForMonth } from './schedule.service';


export const scheduleRouter = Router();

/**
 * GET /api/v1/schedule?month=2026-08
 * Admin-only read-only calendar of pickups and returns for a month.
 */
scheduleRouter.get(
  '/',
  authenticate,
  adminOnly,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const month = (req.query['month'] as string) || formatCurrentMonth();
      // Validate format: YYYY-MM
      if (!/^\d{4}-\d{2}$/.test(month)) {
        res.status(400).json({ success: false, error: 'month must be in YYYY-MM format' });
        return;
      }
      const data = await getScheduleForMonth(month);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
);

function formatCurrentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
