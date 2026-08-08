import { prisma } from '../../lib/prisma';
import { RentalOrderStatus } from '@prisma/client';

export class DashboardService {
  async getStats() {
    const [
      orderCounts,
      totalRevenue,
      depositsHeld,
      lateFeeTotal,
      recentOrders,
      topProducts,
    ] = await Promise.all([
      // Order counts by status
      prisma.rentalOrder.groupBy({
        by: ['status'],
        _count: { id: true },
      }),

      // Total revenue from paid payments
      prisma.payment.aggregate({
        _sum: { amount: true },
        where: { status: 'PAID' },
      }),

      // Security deposits currently held
      prisma.securityDeposit.aggregate({
        _sum: { amountHeld: true },
        where: { status: 'HELD' },
      }),

      // Total late fees charged
      prisma.lateFeeCharge.aggregate({
        _sum: { cappedAmount: true },
      }),

      // Most recent 7 orders with customer info
      prisma.rentalOrder.findMany({
        take: 7,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { firstName: true, lastName: true, email: true } },
          lines: {
            take: 1,
            include: {
              variant: {
                include: { product: { select: { name: true } } },
              },
            },
          },
        },
      }),

      // Top 5 most-rented products
      prisma.rentalOrderLine.groupBy({
        by: ['variantId'],
        _count: { id: true },
        _sum: { lineTotal: true },
        orderBy: { _count: { id: 'desc' } },
        take: 5,
      }),
    ]);

    // Shape order counts into a simple map
    const byStatus = Object.fromEntries(
      orderCounts.map((r) => [r.status, r._count.id]),
    ) as Record<RentalOrderStatus, number>;

    const statusDefaults: Record<RentalOrderStatus, number> = {
      DRAFT: 0, PENDING: 0, CONFIRMED: 0, PICKED_UP: 0,
      RETURNED: 0, LATE_RETURNED: 0, CANCELLED: 0,
    };
    const statusCounts = { ...statusDefaults, ...byStatus };

    const totalOrders = orderCounts.reduce((s, r) => s + r._count.id, 0);
    const activeRentals = (statusCounts.PICKED_UP ?? 0);
    const confirmedPending = (statusCounts.CONFIRMED ?? 0);

    return {
      totalOrders,
      activeRentals,
      confirmedPending,
      lateReturns: statusCounts.LATE_RETURNED ?? 0,
      totalRevenue: totalRevenue._sum.amount ?? 0,
      depositsHeld: depositsHeld._sum.amountHeld ?? 0,
      lateFeeTotal: lateFeeTotal._sum.cappedAmount ?? 0,
      statusCounts,
      recentOrders,
    };
  }
}
