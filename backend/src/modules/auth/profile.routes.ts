import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middleware/authenticate';
import type { Request, Response, NextFunction } from 'express';
import {
  getProfile, updateProfile, changePassword,
  getAddresses, createAddress, updateAddress, deleteAddress, setDefaultAddress,
  getMyPayments,
} from './profile.service';
import notificationsRouter from '../notifications/notifications.routes';

const router = Router();
router.use(authenticate);

// ── Profile ───────────────────────────────────────────────────────────────────

const UpdateProfileSchema = z.object({
  firstName:    z.string().min(1).optional(),
  lastName:     z.string().min(1).optional(),
  profileImage: z.string().url().nullable().optional(),
});

const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword:     z.string().min(8),
});

router.get('/me', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const data = await getProfile(req.user!.id);
    res.json({ data });
  } catch (e) { next(e); }
});

router.patch('/me', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const body = UpdateProfileSchema.parse(req.body);
    const data = await updateProfile(req.user!.id, body);
    res.json({ data });
  } catch (e) { next(e); }
});

router.post('/me/change-password', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { currentPassword, newPassword } = ChangePasswordSchema.parse(req.body);
    await changePassword(req.user!.id, currentPassword, newPassword);
    res.json({ data: { message: 'Password changed successfully' } });
  } catch (e) { next(e); }
});

// ── Addresses ─────────────────────────────────────────────────────────────────

const AddressSchema = z.object({
  line1:      z.string().min(1),
  line2:      z.string().optional(),
  city:       z.string().min(1),
  state:      z.string().min(1),
  postalCode: z.string().min(1),
  country:    z.string().min(1),
  phone:      z.string().min(7),
  isDefault:  z.boolean().optional(),
});

router.get('/addresses', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const data = await getAddresses(req.user!.id);
    res.json({ data });
  } catch (e) { next(e); }
});

router.post('/addresses', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const body = AddressSchema.parse(req.body);
    const data = await createAddress(req.user!.id, body);
    res.status(201).json({ data });
  } catch (e) { next(e); }
});

router.patch('/addresses/:id', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const body = AddressSchema.partial().parse(req.body);
    const data = await updateAddress(req.user!.id, req.params.id, body);
    res.json({ data });
  } catch (e) { next(e); }
});

router.delete('/addresses/:id', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await deleteAddress(req.user!.id, req.params.id);
    res.status(204).send();
  } catch (e) { next(e); }
});

router.post('/addresses/:id/set-default', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const data = await setDefaultAddress(req.user!.id, req.params.id);
    res.json({ data });
  } catch (e) { next(e); }
});

// ── Payments ──────────────────────────────────────────────────────────────────

router.get('/payments', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const data = await getMyPayments(req.user!.id);
    res.json({ data });
  } catch (e) { next(e); }
});

// ── Notifications ─────────────────────────────────────────────────────────────
router.use('/notifications', notificationsRouter);

export default router;
