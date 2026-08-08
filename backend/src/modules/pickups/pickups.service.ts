import { z } from 'zod';
import { PickupsRepository } from './pickups.repository';
import { createError } from '../../middleware/errorHandler';
import { createNotification } from '../notifications/notifications.service';
import { nearestNeighbor } from '../../lib/geocoding';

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

  /**
   * Nearest-neighbour route optimization for SHIPPING pickups on a given date.
   *
   * 1. Loads all SHIPPING orders for the date with geocoded addresses.
   * 2. Skips orders with missing coordinates (appends as needsManualSequencing).
   * 3. Runs nearest-neighbour greedy algorithm from store origin.
   * 4. Bulk-updates Pickup.sequenceNo in one $transaction.
   * 5. Returns the ordered route with distances for the frontend.
   */
  async optimizeRoute(date?: string) {
    const targetDate = date ? new Date(date) : new Date();
    const dayStart = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 0, 0, 0, 0);
    const dayEnd   = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 23, 59, 59, 999);

    const orders = await this.repo.findShippingPickupsForDate(dayStart, dayEnd);

    if (!orders.length) {
      return { route: [], skipped: [], totalOrders: 0 };
    }

    // Split: geocoded (can be routed) vs missing coords (manual fallback)
    const routable: typeof orders = [];
    const skipped: (typeof orders[0] & { needsManualSequencing: true })[] = [];

    for (const order of orders) {
      const addr = order.shippingAddress;
      if (addr && addr.latitude != null && addr.longitude != null) {
        routable.push(order);
      } else {
        skipped.push({ ...order, needsManualSequencing: true });
      }
    }

    // Run nearest-neighbour
    const stops = routable.map((o) => ({
      item: o,
      lat: o.shippingAddress!.latitude!,
      lng: o.shippingAddress!.longitude!,
    }));

    const ordered = nearestNeighbor(stops);

    // Bulk-update sequenceNo in DB
    if (ordered.length) {
      await this.repo.bulkUpdateSequence(
        ordered.map((stop) => ({
          pickupId: stop.item.pickup!.id,
          sequenceNo: stop.position,
        })),
      );
    }

    return {
      route: ordered.map((stop) => ({
        position: stop.position,
        orderId: stop.item.id,
        orderNo: stop.item.orderNo,
        customer: stop.item.customer,
        address: stop.item.shippingAddress,
        firstProduct: stop.item.lines[0]?.variant?.product?.name ?? 'Rental',
        lat: stop.lat,
        lng: stop.lng,
        distanceFromPrevKm: stop.distanceFromPrevKm,
        pickupId: stop.item.pickup?.id,
      })),
      skipped: skipped.map((o) => ({
        orderId: o.id,
        orderNo: o.orderNo,
        needsManualSequencing: true as const,
        reason: 'Address not yet geocoded',
      })),
      totalOrders: orders.length,
    };
  }
}
