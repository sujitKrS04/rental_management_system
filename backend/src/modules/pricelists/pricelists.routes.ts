import { Router } from 'express';
import { PricelistsController } from './pricelists.controller';
import { authenticate } from '../../middleware/authenticate';
import { adminOnly } from '../../middleware/role.middleware';

const controller = new PricelistsController();
export const pricelistsRouter = Router();

pricelistsRouter.use(authenticate, adminOnly);

pricelistsRouter.get('/',                       (req, res, next) => controller.getAll(req, res, next));
pricelistsRouter.post('/',                      (req, res, next) => controller.create(req, res, next));
pricelistsRouter.get('/:id',                    (req, res, next) => controller.getById(req, res, next));
pricelistsRouter.patch('/:id',                  (req, res, next) => controller.update(req, res, next));
pricelistsRouter.delete('/:id',                 (req, res, next) => controller.delete(req, res, next));
pricelistsRouter.post('/:id/items',             (req, res, next) => controller.createItem(req, res, next));
pricelistsRouter.delete('/items/:itemId',       (req, res, next) => controller.deleteItem(req, res, next));
