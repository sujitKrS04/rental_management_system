import { prisma } from '../../lib/prisma';

export class QuotationTemplatesRepository {
  findAll() {
    return prisma.quotationTemplate.findMany({ orderBy: { createdAt: 'desc' } });
  }

  findById(id: string) {
    return prisma.quotationTemplate.findUnique({ where: { id } });
  }

  create(data: { name: string; headerContent: string; footerContent: string }) {
    return prisma.quotationTemplate.create({ data });
  }

  update(id: string, data: { name?: string; headerContent?: string; footerContent?: string }) {
    return prisma.quotationTemplate.update({ where: { id }, data });
  }

  delete(id: string) {
    return prisma.quotationTemplate.delete({ where: { id } });
  }
}
