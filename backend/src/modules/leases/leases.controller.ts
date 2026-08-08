import { Request, Response, NextFunction } from 'express';
import { LeasesService } from './leases.service';

const service = new LeasesService();

export class LeasesController {
  async getAll(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try { res.json({ data: await service.findAll() }); } catch (err) { next(err); }
  }
  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try { res.json({ data: await service.findById(req.params['id']!) }); } catch (err) { next(err); }
  }
  async cancel(req: Request, res: Response, next: NextFunction): Promise<void> {
    try { res.json({ data: await service.cancel(req.params['id']!) }); } catch (err) { next(err); }
  }
  async getByCustomer(req: Request, res: Response, next: NextFunction): Promise<void> {
    try { res.json({ data: await service.findByCustomer(req.params['customerId']!) }); } catch (err) { next(err); }
  }
}
