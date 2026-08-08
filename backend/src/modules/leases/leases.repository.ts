import { prisma } from '../../lib/prisma';
import { RentalOrderStatus } from '@prisma/client';

export class LeasesRepository {
  async findAll() {
    return prisma.rentalOrder.findMany({ include: { lines: true, customer: { select: { id: true, firstName: true, lastName: true, email: true } } } });
  }

  async findById(id: string) {
    return prisma.rentalOrder.findUnique({ where: { id }, include: { lines: true, payments: true, securityDeposit: true, invoice: true } });
  }

  async updateStatus(id: string, status: RentalOrderStatus) {
    return prisma.rentalOrder.update({ where: { id }, data: { status } });
  }

  async findByCustomer(customerId: string) {
    return prisma.rentalOrder.findMany({ where: { customerId }, include: { lines: true } });
  }
}
