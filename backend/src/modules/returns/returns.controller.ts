import { z } from 'zod';
import { Request, Response, NextFunction } from 'express';
import {
  findReturnableOrders,
  findReturnById,
  findLateFeeRules,
  createReturn,
  settleDeposit,
} from './returns.service';

// ── Validation Schemas ────────────────────────────────────────────────────────

const CreateReturnSchema = z.object({
  orderId: z.string().uuid(),
  actualReturnDate: z.string().datetime(),
  conditionInspectionNote: z.string().optional(),
  damageReported: z.boolean(),
  damageDescription: z.string().optional(),
  missingAccessoriesNote: z.string().optional(),
  repairStatus: z.enum(['NOT_REQUIRED', 'PENDING', 'IN_PROGRESS', 'COMPLETED']).default('NOT_REQUIRED'),
});

const SettleDepositSchema = z.object({
  lateFeeRuleId: z.string().uuid().optional(),
});

// ── Helpers ───────────────────────────────────────────────────────────────────

type AuthRequest = Request & { user?: { id: string } };

// ── Controller Handlers ───────────────────────────────────────────────────────

export async function listReturnableOrders(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const orders = await findReturnableOrders();
    res.json({ data: orders });
  } catch (e) {
    next(e);
  }
}

export async function getReturnById(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const returnRecord = await findReturnById(req.params.id);
    if (!returnRecord) {
      res.status(404).json({ error: 'Return not found' });
      return;
    }
    res.json({ data: returnRecord });
  } catch (e) {
    next(e);
  }
}

export async function getLateFeeRules(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const rules = await findLateFeeRules();
    res.json({ data: rules });
  } catch (e) {
    next(e);
  }
}

export async function createReturnHandler(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = CreateReturnSchema.parse(req.body);
    const productReturn = await createReturn(body);
    res.status(201).json({ data: productReturn });
  } catch (e) {
    next(e);
  }
}

export async function settleDepositHandler(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = SettleDepositSchema.parse(req.body);
    const result = await settleDeposit({
      returnId: req.params.id,
      lateFeeRuleId: body.lateFeeRuleId,
    });
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}
