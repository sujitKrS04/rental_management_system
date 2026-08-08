import { prisma } from '../../lib/prisma';

export class PropertiesRepository {
  async findAll() {
    return prisma.product.findMany({ include: { variants: true } });
  }

  async findById(id: string) {
    return prisma.product.findUnique({ where: { id }, include: { variants: true } });
  }

  async create(data: { name: string; description?: string }) {
    return prisma.product.create({ data });
  }

  async update(id: string, data: { name?: string; description?: string }) {
    return prisma.product.update({ where: { id }, data });
  }

  async delete(id: string) {
    return prisma.product.delete({ where: { id } });
  }
}
