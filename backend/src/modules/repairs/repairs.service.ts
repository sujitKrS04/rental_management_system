import { z } from 'zod';
import { RepairsRepository } from './repairs.repository';
import { createError } from '../../middleware/errorHandler';

const repo = new RepairsRepository();

export const UpdateRepairStatusSchema = z.object({
  status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED']),
  note: z.string().optional(),
});

export type UpdateRepairStatusInput = z.infer<typeof UpdateRepairStatusSchema>;

export async function getRepairs() {
  return repo.findRepairableReturns();
}

export async function updateRepairStatus(returnId: string, input: UpdateRepairStatusInput, adminId: string) {
  const existing = await repo.findReturnById(returnId);
  if (!existing) throw createError('Return record not found', 404, 'NOT_FOUND');
  if (existing.repairStatus === 'NOT_REQUIRED') {
    throw createError('This return does not require repair', 400, 'INVALID_STATUS');
  }
  return repo.updateRepairStatus(returnId, input.status, input.note, adminId);
}
