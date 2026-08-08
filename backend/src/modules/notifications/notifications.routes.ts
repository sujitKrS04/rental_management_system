import { Router, Request, Response, NextFunction } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { getNotifications, markOneRead, markAllRead } from './notifications.service';

const router = Router();
router.use(authenticate);

// GET /portal/notifications — list notifications + unread count
router.get('/', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const data = await getNotifications(req.user!.id);
    res.json({ data });
  } catch (e) { next(e); }
});

// PATCH /portal/notifications/read-all — mark all as read
router.patch('/read-all', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await markAllRead(req.user!.id);
    res.json({ data: { success: true } });
  } catch (e) { next(e); }
});

// PATCH /portal/notifications/:id/read — mark one as read
router.patch('/:id/read', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await markOneRead(req.params.id, req.user!.id);
    res.json({ data: { success: true } });
  } catch (e) { next(e); }
});

export default router;
