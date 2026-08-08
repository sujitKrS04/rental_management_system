import { Router } from 'express';
import { listProducts, getProduct, listRentalPeriods } from './catalog.controller';

const router = Router();

// Public — no authentication required for browsing
router.get('/products', listProducts);
router.get('/products/:id', getProduct);
router.get('/rental-periods', listRentalPeriods);

export default router;
