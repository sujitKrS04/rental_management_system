import { Router, Request, Response, NextFunction } from 'express';
import { ProductsController } from './products.controller';
import { authenticate } from '../../middleware/authenticate';
import { adminOnly } from '../../middleware/role.middleware';
import { prisma } from '../../lib/prisma';
import { createError } from '../../middleware/errorHandler';

const controller = new ProductsController();
export const productsRouter = Router();

productsRouter.use(authenticate, adminOnly);

// Barcode lookup — GET /products/lookup?barcode=<code>
// Must come before /:id to avoid the param handler swallowing "lookup".
productsRouter.get('/lookup', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const barcode = req.query.barcode as string | undefined;
    if (!barcode?.trim()) throw createError('barcode query param is required', 400, 'VALIDATION_ERROR');
    const variant = await prisma.productVariant.findUnique({
      where: { barcode },
      include: {
        product: { select: { id: true, name: true } },
        attributeValues: { include: { attributeValue: { include: { attribute: true } } } },
      },
    });
    if (!variant) throw createError(`No variant found for barcode: ${barcode}`, 404, 'NOT_FOUND');
    res.json({ data: variant });
  } catch (e) { next(e); }
});

// Products
productsRouter.get('/',          (req, res, next) => controller.getAll(req, res, next));
productsRouter.post('/',         (req, res, next) => controller.create(req, res, next));
productsRouter.get('/:id',       (req, res, next) => controller.getById(req, res, next));
productsRouter.patch('/:id',     (req, res, next) => controller.update(req, res, next));
productsRouter.delete('/:id',    (req, res, next) => controller.delete(req, res, next));

// Variants (nested under product)
productsRouter.post('/:id/variants',           (req, res, next) => controller.createVariant(req, res, next));
productsRouter.patch('/variants/:variantId',   (req, res, next) => controller.updateVariant(req, res, next));
productsRouter.delete('/variants/:variantId',  (req, res, next) => controller.deleteVariant(req, res, next));

// Attributes (read + add value)
productsRouter.get('/meta/attributes',          (req, res, next) => controller.getAttributes(req, res, next));
productsRouter.post('/meta/attribute-values',   (req, res, next) => controller.createAttributeValue(req, res, next));
