import { Request, Response, NextFunction } from 'express';
import { QuotationTemplatesService } from './quotation-templates.service';

const service = new QuotationTemplatesService();

export class QuotationTemplatesController {
  async getAll(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try { res.json({ data: await service.findAll() }); } catch (err) { next(err); }
  }
  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try { res.json({ data: await service.findById(req.params['id']!) }); } catch (err) { next(err); }
  }
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try { res.status(201).json({ data: await service.create(req.body) }); } catch (err) { next(err); }
  }
  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try { res.json({ data: await service.update(req.params['id']!, req.body) }); } catch (err) { next(err); }
  }
  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try { await service.delete(req.params['id']!); res.status(204).send(); } catch (err) { next(err); }
  }
}
