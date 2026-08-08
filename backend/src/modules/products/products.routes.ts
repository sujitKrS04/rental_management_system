import { Router } from 'express';
import { ProductsController } from './products.controller';
import { authenticate } from '../../middleware/authenticate';
import { adminOnly } from '../../middleware/role.middleware';

const controller = new ProductsController();
export const productsRouter = Router();

productsRouter.use(authenticate, adminOnly);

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
