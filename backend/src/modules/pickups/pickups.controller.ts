import { Request, Response, NextFunction } from 'express';
import { PickupsService, ConfirmPickupSchema } from './pickups.service';
import { PickupsRepository } from './pickups.repository';

const repo = new PickupsRepository();
const service = new PickupsService(repo);

export async function listPickups(_req: Request, res: Response, next: NextFunction) {
  try {
    const pickups = await service.getPickups();
    res.json({ data: pickups });
  } catch (e) {
    next(e);
  }
}

export async function getPickupByOrderId(req: Request, res: Response, next: NextFunction) {
  try {
    const pickup = await service.getPickupByOrderId(req.params.orderId);
    res.json({ data: pickup });
  } catch (e) {
    next(e);
  }
}

export async function confirmPickup(req: Request, res: Response, next: NextFunction) {
  try {
    const body = ConfirmPickupSchema.parse(req.body);
    const adminId = (req as Request & { user?: { id: string } }).user?.id ?? '';
    const result = await service.confirmPickup(body, adminId);
    res.status(201).json({ data: result });
  } catch (e) {
    next(e);
  }
}

export async function updateSequence(req: Request, res: Response, next: NextFunction) {
  try {
    const { sequenceNo } = req.body;
    if (typeof sequenceNo !== 'number') {
      res.status(400).json({ error: 'sequenceNo must be a number' });
      return;
    }
    const pickup = await service.updateSequence(req.params.id, sequenceNo);
    res.json({ data: pickup });
  } catch (e) {
    next(e);
  }
}

export async function optimizeRoute(req: Request, res: Response, next: NextFunction) {
  try {
    const date = typeof req.body.date === 'string' ? req.body.date : undefined;
    const result = await service.optimizeRoute(date);
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}
