import { prisma } from '../../lib/prisma';

export interface ChecklistItemInput {
  description: string;
  isChecked: boolean;
}

export interface ConfirmPickupParams {
  orderId: string;
  adminId: string;
  sequenceNo?: number;
  checklistItems: ChecklistItemInput[];
}

export class PickupsRepository {
  /**
   * Fetch all orders suitable for pickup view:
   * Orders with status CONFIRMED, INVOICED, or PICKED_UP.
   * Sorted by pickup.sequenceNo ascending (nulls last) then createdAt desc.
   */
  async findScheduledPickups() {
    const orders = await prisma.rentalOrder.findMany({
      where: {
        status: { in: ['CONFIRMED', 'INVOICED', 'PICKED_UP'] },
      },
      include: {
        customer: { select: { id: true, firstName: true, lastName: true, email: true } },
        handledBy: { select: { id: true, firstName: true, lastName: true } },
        shippingAddress: true,
        lines: {
          include: {
            variant: {
              include: {
                product: { select: { id: true, name: true } },
                attributeValues: {
                  include: { attributeValue: { include: { attribute: true } } },
                },
              },
            },
            rentalPeriod: true,
          },
        },
        pickup: {
          include: {
            checklistItems: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Sort by sequenceNo ascending if available, fallback to index
    return orders.sort((a, b) => {
      const seqA = a.pickup?.sequenceNo ?? 9999;
      const seqB = b.pickup?.sequenceNo ?? 9999;
      return seqA - seqB;
    });
  }

  async findPickupByOrderId(orderId: string) {
    return prisma.rentalOrder.findUnique({
      where: { id: orderId },
      include: {
        customer: { select: { id: true, firstName: true, lastName: true, email: true } },
        handledBy: { select: { id: true, firstName: true, lastName: true } },
        shippingAddress: true,
        lines: {
          include: {
            variant: { include: { product: { select: { id: true, name: true } } } },
            rentalPeriod: true,
          },
        },
        pickup: {
          include: {
            checklistItems: true,
          },
        },
      },
    });
  }

  /**
   * The atomic transaction for pickup confirmation.
   *
   * Stock was already decremented at order creation (checkout → createOrderTransaction).
   * Pickup must NOT touch stock again — that would double-deduct.
   *
   * Steps:
   *   1. Guard: reject if already PICKED_UP (idempotency for admin retries)
   *   2. Upsert Pickup record (safe for re-confirm flow)
   *   3. Replace PickupChecklistItem entries atomically
   *   4. Flip RentalOrder.status → PICKED_UP
   */
  async confirmPickupTransaction(params: ConfirmPickupParams) {
    return prisma.$transaction(async (tx) => {
      const order = await tx.rentalOrder.findUnique({
        where: { id: params.orderId },
        include: { lines: true },
      });

      if (!order) {
        throw new Error(`Order ${params.orderId} not found`);
      }

      // Idempotency guard — re-hitting confirm on an already PICKED_UP order is safe
      // (admin UI may retry if network blips). Allow it through but don't double-process.
      if (order.status === 'PICKED_UP') {
        // Just re-fetch and return the current state
        const existing = await tx.pickup.findUnique({
          where: { orderId: params.orderId },
        });
        if (existing) {
          const currentOrder = await tx.rentalOrder.findUnique({
            where: { id: params.orderId },
            include: {
              customer: { select: { id: true, firstName: true, lastName: true, email: true } },
              handledBy: { select: { id: true, firstName: true, lastName: true } },
              lines: {
                include: {
                  variant: { include: { product: { select: { id: true, name: true } } } },
                  rentalPeriod: true,
                },
              },
              pickup: { include: { checklistItems: true } },
            },
          });
          return { order: currentOrder!, pickup: existing };
        }
      }

      const now = new Date();

      // 1. Upsert Pickup record
      const pickup = await tx.pickup.upsert({
        where: { orderId: params.orderId },
        create: {
          orderId: params.orderId,
          scheduledDate: now,
          sequenceNo: params.sequenceNo ?? 1,
          confirmedAt: now,
        },
        update: {
          sequenceNo: params.sequenceNo ?? undefined,
          confirmedAt: now,
        },
      });

      // 2. Replace checklist items atomically
      await tx.pickupChecklistItem.deleteMany({
        where: { pickupId: pickup.id },
      });

      if (params.checklistItems && params.checklistItems.length > 0) {
        await tx.pickupChecklistItem.createMany({
          data: params.checklistItems.map((item) => ({
            pickupId: pickup.id,
            description: item.description,
            isChecked: item.isChecked,
          })),
        });
      }

      // NOTE: Stock was already decremented at checkout (createOrderTransaction step 7).
      // Do NOT create StockMovement or decrement stockQuantity here.

      // 3. Flip RentalOrder.status → PICKED_UP
      const updatedOrder = await tx.rentalOrder.update({
        where: { id: params.orderId },
        data: {
          status: 'PICKED_UP',
          handledById: params.adminId,
        },
        include: {
          customer: { select: { id: true, firstName: true, lastName: true, email: true } },
          handledBy: { select: { id: true, firstName: true, lastName: true } },
          lines: {
            include: {
              variant: { include: { product: { select: { id: true, name: true } } } },
              rentalPeriod: true,
            },
          },
          pickup: {
            include: { checklistItems: true },
          },
        },
      });

      return { order: updatedOrder, pickup };
    });
  }

  async updateSequence(pickupId: string, sequenceNo: number) {
    return prisma.pickup.update({
      where: { id: pickupId },
      data: { sequenceNo },
    });
  }

  /**
   * Fetch all SHIPPING orders with a Pickup scheduled on the given date
   * that also have a shippingAddress with non-null lat/lng.
   */
  async findShippingPickupsForDate(dateStart: Date, dateEnd: Date) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rentalOrderAny = prisma.rentalOrder as any;
    return rentalOrderAny.findMany({
      where: {
        deliveryMethod: 'SHIPPING',
        status: { in: ['CONFIRMED', 'INVOICED'] },
        shippingAddress: {
          latitude: { not: null },
          longitude: { not: null },
        },
        pickup: {
          scheduledDate: { gte: dateStart, lte: dateEnd },
        },
      },
      include: {
        customer: { select: { id: true, firstName: true, lastName: true } },
        shippingAddress: true,
        pickup: true,
        lines: {
          take: 1,
          include: { variant: { include: { product: { select: { name: true } } } } },
        },
      },
    }) as Promise<Array<{
      id: string; orderNo: string; deliveryMethod: string; status: string;
      customer: { id: string; firstName: string; lastName: string };
      shippingAddress: { id: string; line1: string; city: string; state: string; postalCode: string; country: string; latitude: number | null; longitude: number | null } | null;
      pickup: { id: string; sequenceNo: number | null; scheduledDate: Date } | null;
      lines: Array<{ variant: { product: { name: string } } }>;
    }>>;
  }

  /** Bulk-update sequenceNo for a list of pickups in one $transaction. */
  async bulkUpdateSequence(updates: { pickupId: string; sequenceNo: number }[]) {
    return prisma.$transaction(
      updates.map(({ pickupId, sequenceNo }) =>
        prisma.pickup.update({ where: { id: pickupId }, data: { sequenceNo } }),
      ),
    );
  }
}
