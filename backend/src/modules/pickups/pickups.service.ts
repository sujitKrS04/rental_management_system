import { z } from 'zod';
import { PickupsRepository } from './pickups.repository';
import { createError } from '../../middleware/errorHandler';
import { createNotification } from '../notifications/notifications.service';

export const ConfirmPickupSchema = z.object({
  orderId: z.string().uuid(),
  sequenceNo: z.number().int().min(1).optional(),
  checklistItems: z.array(
    z.object({
      description: z.string().min(1),
      isChecked: z.boolean(),
    }),
  ).default([]),
});

export type ConfirmPickupInput = z.infer<typeof ConfirmPickupSchema>;

export class PickupsService {
  constructor(private readonly repo: PickupsRepository) {}

  getPickups() {
    return this.repo.findScheduledPickups();
  }

  async getPickupByOrderId(orderId: string) {
    const pickup = await this.repo.findPickupByOrderId(orderId);
    if (!pickup) throw createError('Order or pickup not found', 404, 'NOT_FOUND');
    return pickup;
  }

  async confirmPickup(input: ConfirmPickupInput, adminId: string) {
    const existing = await this.repo.findPickupByOrderId(input.orderId);
    if (!existing) {
      throw createError('Rental order not found', 404, 'NOT_FOUND');
    }

    if (existing.status === 'CANCELLED') {
      throw createError('Cannot process pickup for a cancelled order', 409, 'INVALID_STATUS');
    }

    try {
      const result = await this.repo.confirmPickupTransaction({
        orderId: input.orderId,
        adminId,
        sequenceNo: input.sequenceNo,
        checklistItems: input.checklistItems,
      });

      // Notify the customer (outside the DB transaction — notification failure
      // must not roll back the pickup confirmation).
      const customerId = result.order.customer.id;
      const firstProduct = result.order.lines[0]?.variant?.product?.name ?? 'your rental';
      void createNotification(
        customerId,
        `Your rental of "${firstProduct}" has been picked up. Enjoy!`,
      ).catch(() => { /* non-critical */ });

      return result;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Pickup confirmation failed';
      throw createError(msg, 400, 'PICKUP_FAILED');
    }
  }

  async updateSequence(pickupId: string, sequenceNo: number) {
    try {
      return await this.repo.updateSequence(pickupId, sequenceNo);
    } catch (err: unknown) {
      throw createError('Failed to update sequence number', 400, 'UPDATE_FAILED');
    }
  }
}
