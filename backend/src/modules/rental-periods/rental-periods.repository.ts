import { prisma } from '../../lib/prisma';
import { LateFeeUnit } from '@prisma/client';

export class RentalPeriodsRepository {
  findAll() {
    return prisma.rentalPeriod.findMany({ orderBy: { unit: 'asc' } });
  }

  create(data: { name: string; unit: LateFeeUnit; duration: number }) {
    return prisma.rentalPeriod.create({ data });
  }

  update(id: string, data: { name?: string; unit?: LateFeeUnit; duration?: number }) {
    return prisma.rentalPeriod.update({ where: { id }, data });
  }

  delete(id: string) {
    return prisma.rentalPeriod.delete({ where: { id } });
  }
}
