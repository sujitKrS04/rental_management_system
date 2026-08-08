import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { anyRole, requireRole } from '../../middleware/role.middleware';
import { createOrder, getMyOrders, getMyOrderById, getAllOrders } from './orders.controller';

const router = Router();

// All order routes require authentication
router.use(authenticate);

// Admin only routes
router.get('/', requireRole('ADMIN'), getAllOrders);

// Any role routes (portal users + admins placing orders)
router.post('/', anyRole, createOrder);
router.get('/my', anyRole, getMyOrders);
router.get('/my/:id', anyRole, getMyOrderById);

export default router;
