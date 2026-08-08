import { Router, Request, Response, NextFunction } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireRole } from '../../middleware/role.middleware';
import { getRepairs, updateRepairStatus, UpdateRepairStatusSchema } from './repairs.service';

const router = Router();
router.use(authenticate);
router.use(requireRole('ADMIN'));

// GET /repairs — list all returns requiring repair
router.get('/', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const data = await getRepairs();
    res.json({ data });
  } catch (e) { next(e); }
});


// PATCH /repairs/:returnId/status — advance repair status + log entry
router.patch('/:returnId/status', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const input = UpdateRepairStatusSchema.parse(req.body);
    const data = await updateRepairStatus(req.params.returnId, input, req.user!.id);
    res.json({ data });
  } catch (e) { next(e); }
});

export default router;
