import { Request, Response, NextFunction } from 'express';
import { PropertiesService } from './properties.service';

const service = new PropertiesService();

export class PropertiesController {
  async getAll(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const properties = await service.findAll();
      res.json({ data: properties });
    } catch (err) {
      next(err);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const property = await service.findById(req.params['id']!);
      res.json({ data: property });
    } catch (err) {
      next(err);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const property = await service.create(req.body);
      res.status(201).json({ data: property });
    } catch (err) {
      next(err);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const property = await service.update(req.params['id']!, req.body);
      res.json({ data: property });
    } catch (err) {
      next(err);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await service.delete(req.params['id']!);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  }
}
