import { prisma } from '../../lib/prisma';

export async function getDashboardMetrics() {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const todayEnd   = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [
    // 1. Active Rentals: PICKED_UP orders
    activeRentalsCount,

    // 2. Rentals Due Today: lines whose endDate falls today and order is still PICKED_UP
    rentalsDueTodayCount,

    // 3. Upcoming Pickups (next 7 days): CONFIRMED/INVOICED with a scheduled pickup date
    upcomingPickupsCount,

    // 4. Upcoming Returns (next 7 days): PICKED_UP with endDate in next 7 days
    upcomingReturnsCount,

    // 5. Overdue: endDate < now AND no actualReturnDate (still PICKED_UP)
    overdueCount,

    // 6. Revenue from Rental Payments only
    rentalRevenue,

    // 7. Security Deposits currently HELD
    depositsHeld,

    // 8. Late Fee Collection total
    lateFeeCollection,

    // Bonus for recent orders table
    recentOrders,

    // Status breakdown
    orderStatusCounts,
  ] = await Promise.all([
    // 1. Active Rentals
    prisma.rentalOrder.count({
      where: { status: 'PICKED_UP' },
    }),

    // 2. Rentals Due Today: any line for a PICKED_UP order whose endDate is today
    prisma.rentalOrderLine.count({
      where: {
        order: { status: 'PICKED_UP' },
        endDate: { gte: todayStart, lte: todayEnd },
      },
    }),

    // 3. Upcoming Pickups: CONFIRMED or INVOICED orders with a Pickup.scheduledDate in next 7 days
    prisma.pickup.count({
      where: {
        scheduledDate: { gte: now, lte: sevenDaysFromNow },
        confirmedAt: null,
        order: { status: { in: ['CONFIRMED', 'INVOICED'] } },
      },
    }),

    // 4. Upcoming Returns: PICKED_UP lines with endDate in next 7 days
    prisma.rentalOrderLine.count({
      where: {
        order: { status: 'PICKED_UP' },
        endDate: { gte: now, lte: sevenDaysFromNow },
      },
    }),

    // 5. Overdue: PICKED_UP orders with at least one line endDate < now and no Return record
    prisma.rentalOrder.count({
      where: {
        status: 'PICKED_UP',
        productReturn: null,
        lines: {
          some: { endDate: { lt: now } },
        },
      },
    }),

    // 6. Revenue — RENTAL_PAYMENT paid amounts only
    prisma.payment.aggregate({
      _sum: { amount: true },
      where: { type: 'RENTAL_PAYMENT', status: 'PAID' },
    }),

    // 7. Security Deposits Held
    prisma.securityDeposit.aggregate({
      _sum: { amountHeld: true },
      where: { status: 'HELD' },
    }),

    // 8. Late Fee Collection
    prisma.lateFeeCharge.aggregate({
      _sum: { cappedAmount: true },
    }),

    // Recent orders
    prisma.rentalOrder.findMany({
      take: 8,
      orderBy: { createdAt: 'desc' },
      include: {
        customer: { select: { firstName: true, lastName: true, email: true } },
        lines: {
          take: 1,
          include: { variant: { include: { product: { select: { name: true } } } } },
        },
      },
    }),

    // Status breakdown
    prisma.rentalOrder.groupBy({
      by: ['status'],
      _count: { id: true },
    }),
  ]);

  const statusCounts = Object.fromEntries(
    orderStatusCounts.map((r) => [r.status, r._count.id]),
  );

  return {
    // The 8 required metrics
    activeRentals:    activeRentalsCount,
    rentalsDueToday:  rentalsDueTodayCount,
    upcomingPickups:  upcomingPickupsCount,
    upcomingReturns:  upcomingReturnsCount,
    overdueRentals:   overdueCount,
    rentalRevenue:    Number(rentalRevenue._sum.amount ?? 0),
    depositsHeld:     Number(depositsHeld._sum.amountHeld ?? 0),
    lateFeeCollection: Number(lateFeeCollection._sum.cappedAmount ?? 0),

    // Extras for bottom panel
    totalOrders: orderStatusCounts.reduce((s, r) => s + r._count.id, 0),
    statusCounts,
    recentOrders,
  };
}
