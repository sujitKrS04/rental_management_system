import { prisma } from '../../lib/prisma';
import { PaymentStatus } from '@prisma/client';

export class PaymentsRepository {
  async findAll() {
    return prisma.payment.findMany({
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
    });
  }

  async findByOrder(orderId: string) {
    return prisma.payment.findMany({
      where: { orderId },
      include: { user: { select: { id: true, firstName: true, lastName: true } } },
    });
  }

  async updateStatus(id: string, status: PaymentStatus) {
    return prisma.payment.update({ where: { id }, data: { status } });
  }
}
