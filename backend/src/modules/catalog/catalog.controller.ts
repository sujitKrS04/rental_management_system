import { Request, Response, NextFunction } from 'express';
import { CatalogRepository } from './catalog.repository';
import { createError } from '../../middleware/errorHandler';

const repo = new CatalogRepository();

export async function listProducts(_req: Request, res: Response, next: NextFunction) {
  try {
    const products = await repo.findAllProducts();
    res.json({ data: products });
  } catch (err) {
    next(err);
  }
}

export async function getProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const product = await repo.findProductById(req.params.id);
    if (!product) return next(createError('Product not found', 404, 'NOT_FOUND'));
    res.json({ data: product });
  } catch (err) {
    next(err);
  }
}

export async function listRentalPeriods(_req: Request, res: Response, next: NextFunction) {
  try {
    const periods = await repo.findRentalPeriods();
    res.json({ data: periods });
  } catch (err) {
    next(err);
  }
}
