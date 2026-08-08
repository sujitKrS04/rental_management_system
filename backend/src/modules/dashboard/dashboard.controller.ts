import { Request, Response, NextFunction } from 'express';
import { DashboardService } from './dashboard.service';

const service = new DashboardService();

export class DashboardController {
  async getStats(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const stats = await service.getStats();
      res.json({ success: true, data: stats });
    } catch (err) {
      next(err);
    }
  }
}
