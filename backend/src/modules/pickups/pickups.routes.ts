import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { adminOnly } from '../../middleware/role.middleware';
import {
  listPickups,
  getPickupByOrderId,
  confirmPickup,
  updateSequence,
} from './pickups.controller';

const router = Router();

// All pickup management routes are ADMIN-ONLY per prompt requirements
router.use(authenticate, adminOnly);

router.get('/', listPickups);
router.post('/confirm', confirmPickup);
router.get('/:orderId', getPickupByOrderId);
router.patch('/:id/sequence', updateSequence);

export default router;
