import { Router } from 'express';
import { PaymentsController } from './payments.controller';
import { authenticate } from '../../middleware/authenticate';
import { adminOnly } from '../../middleware/role.middleware';

const controller = new PaymentsController();
export const paymentsRouter = Router();

paymentsRouter.use(authenticate);

paymentsRouter.get('/', adminOnly, (req, res, next) => controller.getAll(req, res, next));
paymentsRouter.get('/order/:orderId', (req, res, next) => controller.getByOrder(req, res, next));
paymentsRouter.patch('/:id/mark-paid', adminOnly, (req, res, next) => controller.markPaid(req, res, next));
