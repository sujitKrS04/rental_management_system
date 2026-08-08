import { Router } from 'express';
import { TenantsController } from './tenants.controller';
import { authenticate } from '../../middleware/authenticate';
import { adminOnly } from '../../middleware/role.middleware';

const controller = new TenantsController();
export const tenantsRouter = Router();

tenantsRouter.use(authenticate);

tenantsRouter.get('/', adminOnly, (req, res, next) => controller.getAll(req, res, next));
tenantsRouter.get('/:id', (req, res, next) => controller.getById(req, res, next));
tenantsRouter.patch('/:id', (req, res, next) => controller.update(req, res, next));
tenantsRouter.delete('/:id', adminOnly, (req, res, next) => controller.delete(req, res, next));
tenantsRouter.get('/:id/orders', (req, res, next) => controller.getOrders(req, res, next));
