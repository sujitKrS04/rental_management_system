import { prisma } from '../../lib/prisma';

export class TenantsRepository {
  async findAll() {
    return prisma.user.findMany({ where: { role: 'PORTAL_USER' }, select: { id: true, firstName: true, lastName: true, email: true, createdAt: true } });
  }

  async findById(id: string) {
    return prisma.user.findUnique({ where: { id }, select: { id: true, firstName: true, lastName: true, email: true, createdAt: true } });
  }

  async update(id: string, data: { firstName?: string; lastName?: string }) {
    return prisma.user.update({ where: { id }, data });
  }

  async delete(id: string) {
    return prisma.user.delete({ where: { id } });
  }

  async findOrdersByTenant(userId: string) {
    return prisma.rentalOrder.findMany({ where: { customerId: userId }, include: { lines: true } });
  }
}
