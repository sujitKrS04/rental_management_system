import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { adminOnly } from '../../middleware/role.middleware';
import {
  listQuotations,
  getQuotation,
  createQuotation,
  addLine,
  removeLine,
  sendQuotation,
  cancelQuotation,
  confirmQuotation,
  listCustomers,
  listTemplates,
  listVariants,
  listRentalPeriods,
} from './quotations.controller';

const router = Router();

// All routes are admin-only
router.use(authenticate, adminOnly);

// ── Lookup helpers (for builder UI) ───────────────────────────────────────────
router.get('/customers',     listCustomers);
router.get('/templates',     listTemplates);
router.get('/variants',      listVariants);
router.get('/rental-periods', listRentalPeriods);

// ── Quotation CRUD ────────────────────────────────────────────────────────────
router.get('/',    listQuotations);
router.post('/',   createQuotation);
router.get('/:id', getQuotation);

// ── Quotation Lines ───────────────────────────────────────────────────────────
router.post('/:id/lines',          addLine);
router.delete('/:id/lines/:lineId', removeLine);

// ── Status transitions ────────────────────────────────────────────────────────
router.patch('/:id/send',    sendQuotation);
router.patch('/:id/cancel',  cancelQuotation);
router.post('/:id/confirm',  confirmQuotation);

export default router;
