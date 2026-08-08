import { Request, Response, NextFunction } from 'express';
import { getDashboardMetrics } from './dashboard.service';

export class DashboardController {
  async getMetrics(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await getDashboardMetrics();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
}
