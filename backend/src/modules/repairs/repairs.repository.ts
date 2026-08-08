import { prisma } from '../../lib/prisma';
import type { RepairStatus } from '@prisma/client';

const RETURN_WITH_CONTEXT = {
  repairLogs: { orderBy: { createdAt: 'asc' as const } },
  order: {
    include: {
      customer: { select: { id: true, firstName: true, lastName: true, email: true } },
      lines: {
        take: 1,
        include: {
          variant: { include: { product: { select: { name: true } } } },
        },
      },
    },
  },
};

export class RepairsRepository {
  /** All returns that require repair attention (status != NOT_REQUIRED) */
  findRepairableReturns() {
    return prisma.return.findMany({
      where: { repairStatus: { not: 'NOT_REQUIRED' } },
      include: RETURN_WITH_CONTEXT,
      orderBy: { createdAt: 'desc' },
    });
  }

  findReturnById(returnId: string) {
    return prisma.return.findUnique({
      where: { id: returnId },
      include: RETURN_WITH_CONTEXT,
    });
  }

  /** Update repairStatus + append a RepairLog in one transaction */
  async updateRepairStatus(returnId: string, status: RepairStatus, note: string | undefined, adminId: string) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.return.update({
        where: { id: returnId },
        data: { repairStatus: status },
        include: RETURN_WITH_CONTEXT,
      });

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (tx as any).repairLog.create({
        data: { returnId, status, note: note ?? null, updatedById: adminId },
      });

      return updated;
    });
  }
}
