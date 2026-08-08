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
   * The atomic transaction for pickup confirmation:
   * 1. Upsert Pickup record
   * 2. Save PickupChecklistItem entries
   * 3. Create negative StockMovement entries (change = -quantity, reason = 'PICKUP')
   * 4. Update RentalOrder.status -> PICKED_UP and handledById -> adminId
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

      // 2. Delete existing checklist items if re-confirming, then create new ones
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

      // 3. Create negative StockMovement entries for each variant line
      for (const line of order.lines) {
        await tx.stockMovement.create({
          data: {
            variantId: line.variantId,
            change: -line.quantity,
            reason: 'PICKUP',
          },
        });
      }

      // 4. Update RentalOrder.status -> PICKED_UP and handledById -> adminId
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
}
