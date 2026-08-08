import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { anyRole } from '../../middleware/role.middleware';
import { createOrder, getMyOrders, getMyOrderById } from './orders.controller';

const router = Router();

// All order routes require authentication
router.use(authenticate, anyRole);

router.post('/', createOrder);
router.get('/my', getMyOrders);
router.get('/my/:id', getMyOrderById);

export default router;
