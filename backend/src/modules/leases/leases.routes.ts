import { Router } from 'express';
import { LeasesController } from './leases.controller';
import { authenticate } from '../../middleware/authenticate';
import { adminOnly } from '../../middleware/role.middleware';

const controller = new LeasesController();
export const leasesRouter = Router();

leasesRouter.use(authenticate);

leasesRouter.get('/', adminOnly, (req, res, next) => controller.getAll(req, res, next));
leasesRouter.get('/customer/:customerId', (req, res, next) => controller.getByCustomer(req, res, next));
leasesRouter.get('/:id', (req, res, next) => controller.getById(req, res, next));
leasesRouter.patch('/:id/cancel', adminOnly, (req, res, next) => controller.cancel(req, res, next));
