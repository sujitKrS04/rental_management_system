import { prisma } from '../../lib/prisma';

export interface SchedulePickup {
  id: string;
  orderNo: string;
  customerName: string;
  productName: string;
  scheduledDate: string;
  status: string;
}

export interface ScheduleReturn {
  id: string;
  orderNo: string;
  customerName: string;
  productName: string;
  scheduledDate: string;
  status: string;
  isLate: boolean;
}

export interface ScheduleResult {
  pickups: SchedulePickup[];
  returns: ScheduleReturn[];
}

/**
 * GET /api/v1/schedule?month=2026-08
 *
 * Returns all pickups and returns scheduled in the given calendar month,
 * joined with order/customer/product context. Read-only aggregation,
 * same pattern as the dashboard module — no new business logic.
 */
export async function getScheduleForMonth(month: string): Promise<ScheduleResult> {
  // Parse "2026-08" → start/end of month UTC
  const [yearStr, monthStr] = month.split('-');
  const year = parseInt(yearStr ?? String(new Date().getFullYear()), 10);
  const mon = parseInt(monthStr ?? String(new Date().getMonth() + 1), 10);
  const start = new Date(Date.UTC(year, mon - 1, 1));
  const end   = new Date(Date.UTC(year, mon, 1)); // exclusive

  // Pickups
  const pickups = await prisma.pickup.findMany({
    where: {
      scheduledDate: { gte: start, lt: end },
    },
    include: {
      order: {
        select: {
          id: true,
          orderNo: true,
          status: true,
          customer: { select: { firstName: true, lastName: true } },
          lines: {
            take: 1,
            select: { variant: { select: { product: { select: { name: true } } } } },
          },
        },
      },
    },
    orderBy: { scheduledDate: 'asc' },
  });

  // Returns
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const returns = await (prisma as any).productReturn.findMany({
    where: {
      scheduledDate: { gte: start, lt: end },
    },
    include: {
      order: {
        select: {
          id: true,
          orderNo: true,
          status: true,
          customer: { select: { firstName: true, lastName: true } },
          lines: {
            take: 1,
            select: { variant: { select: { product: { select: { name: true } } } } },
          },
        },
      },
    },
    orderBy: { scheduledDate: 'asc' },
  });

  return {
    pickups: pickups.map((p) => ({
      id: p.id,
      orderNo: p.order.orderNo,
      customerName: `${p.order.customer.firstName} ${p.order.customer.lastName}`,
      productName: p.order.lines[0]?.variant?.product?.name ?? '—',
      scheduledDate: p.scheduledDate.toISOString(),
      status: p.order.status,
    })),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    returns: returns.map((r: any) => ({
      id: r.id,
      orderNo: r.order.orderNo,
      customerName: `${r.order.customer.firstName} ${r.order.customer.lastName}`,
      productName: r.order.lines[0]?.variant?.product?.name ?? '—',
      scheduledDate: r.scheduledDate.toISOString(),
      status: r.order.status,
      isLate: r.isLate,
    })),
  };
}
