import { Request, Response, NextFunction } from 'express';
import { PaymentsService } from './payments.service';

const service = new PaymentsService();

export class PaymentsController {
  async getAll(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try { res.json({ data: await service.findAll() }); }
    catch (err) { next(err); }
  }

  async getByOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try { res.json({ data: await service.findByOrder(req.params.orderId!) }); }
    catch (err) { next(err); }
  }

  async markPaid(req: Request, res: Response, next: NextFunction): Promise<void> {
    try { res.json({ data: await service.markPaid(req.params.id!) }); }
    catch (err) { next(err); }
  }
}
