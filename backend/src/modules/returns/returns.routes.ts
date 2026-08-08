import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { adminOnly } from '../../middleware/role.middleware';
import {
  listReturnableOrders,
  getReturnById,
  getLateFeeRules,
  createReturnHandler,
  settleDepositHandler,
} from './returns.controller';

const router = Router();

// All return management routes are ADMIN-ONLY
router.use(authenticate, adminOnly);

// Lookup helpers for frontend
router.get('/late-fee-rules', getLateFeeRules);

// Return management
router.get('/', listReturnableOrders);
router.get('/:id', getReturnById);

// POST /returns — Step 1: Inspection, creates Return record, deposit stays HELD
router.post('/', createReturnHandler);

// POST /returns/:id/settle — Step 2: Settle deposit (idempotency guarded)
router.post('/:id/settle', settleDepositHandler);

export default router;
