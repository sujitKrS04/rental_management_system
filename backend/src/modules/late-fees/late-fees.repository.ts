import { prisma } from '../../lib/prisma';
import { LateFeeUnit } from '@prisma/client';

export class LateFeesRepository {
  findAll() {
    return prisma.lateFeeRule.findMany({ orderBy: { createdAt: 'desc' } });
  }

  create(data: {
    name: string;
    unit: LateFeeUnit;
    ratePerUnit: number;
    gracePeriod?: number;
    maxLateFee?: number | null;
  }) {
    return prisma.lateFeeRule.create({ data });
  }

  update(
    id: string,
    data: {
      name?: string;
      unit?: LateFeeUnit;
      ratePerUnit?: number;
      gracePeriod?: number;
      maxLateFee?: number | null;
    },
  ) {
    return prisma.lateFeeRule.update({ where: { id }, data });
  }

  delete(id: string) {
    return prisma.lateFeeRule.delete({ where: { id } });
  }
}
