import { Request, Response, NextFunction } from 'express';
import { ProductsService } from './products.service';

const service = new ProductsService();

export class ProductsController {
  // ── Products ──────────────────────────────────────────────────────────────

  async getAll(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      res.json({ data: await service.findAll() });
    } catch (err) { next(err); }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      res.json({ data: await service.findById(req.params['id']!) });
    } catch (err) { next(err); }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const product = await service.create(req.body);
      res.status(201).json({ data: product });
    } catch (err) { next(err); }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      res.json({ data: await service.update(req.params['id']!, req.body) });
    } catch (err) { next(err); }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await service.delete(req.params['id']!);
      res.status(204).send();
    } catch (err) { next(err); }
  }

  // ── Variants ──────────────────────────────────────────────────────────────

  async createVariant(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const variant = await service.createVariant(req.params['id']!, req.body);
      res.status(201).json({ data: variant });
    } catch (err) { next(err); }
  }

  async updateVariant(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      res.json({ data: await service.updateVariant(req.params['variantId']!, req.body) });
    } catch (err) { next(err); }
  }

  async deleteVariant(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await service.deleteVariant(req.params['variantId']!);
      res.status(204).send();
    } catch (err) { next(err); }
  }

  // ── Attributes ────────────────────────────────────────────────────────────

  async getAttributes(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      res.json({ data: await service.findAllAttributes() });
    } catch (err) { next(err); }
  }

  async createAttributeValue(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { attributeId, value } = req.body as { attributeId: string; value: string };
      const av = await service.createAttributeValue(attributeId, value);
      res.status(201).json({ data: av });
    } catch (err) { next(err); }
  }
}
