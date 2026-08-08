import { prisma } from '../../lib/prisma';

export class PricelistsRepository {
  findAll() {
    return prisma.priceList.findMany({
      include: {
        _count: { select: { items: true } },
        items: {
          include: {
            product: { select: { id: true, name: true } },
            variant: { select: { id: true, sku: true } },
            rentalPeriod: { select: { id: true, name: true, unit: true } },
          },
          orderBy: [{ product: { name: 'asc' } }, { rentalPeriod: { unit: 'asc' } }],
        },
      },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
  }

  findById(id: string) {
    return prisma.priceList.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true } },
            variant: { select: { id: true, sku: true } },
            rentalPeriod: { select: { id: true, name: true, unit: true } },
          },
          orderBy: [{ product: { name: 'asc' } }],
        },
      },
    });
  }

  async create(data: {
    name: string;
    isDefault?: boolean;
    validFrom?: Date | null;
    validTo?: Date | null;
  }) {
    // Unset any existing default before setting a new one
    if (data.isDefault) {
      await prisma.priceList.updateMany({
        where: { isDefault: true },
        data: { isDefault: false },
      });
    }
    return prisma.priceList.create({ data });
  }

  async update(
    id: string,
    data: {
      name?: string;
      isDefault?: boolean;
      validFrom?: Date | null;
      validTo?: Date | null;
    },
  ) {
    if (data.isDefault) {
      await prisma.priceList.updateMany({
        where: { isDefault: true, id: { not: id } },
        data: { isDefault: false },
      });
    }
    return prisma.priceList.update({ where: { id }, data });
  }

  delete(id: string) {
    return prisma.priceList.delete({ where: { id } });
  }

  // ── Items ─────────────────────────────────────────────────────────────────

  createItem(data: {
    priceListId: string;
    productId: string;
    variantId?: string | null;
    rentalPeriodId: string;
    pricePerUnit: number;
  }) {
    return prisma.priceListItem.create({
      data: {
        priceListId: data.priceListId,
        productId: data.productId,
        variantId: data.variantId ?? null,
        rentalPeriodId: data.rentalPeriodId,
        pricePerUnit: data.pricePerUnit,
      },
      include: {
        product: { select: { id: true, name: true } },
        variant: { select: { id: true, sku: true } },
        rentalPeriod: { select: { id: true, name: true, unit: true } },
      },
    });
  }

  deleteItem(id: string) {
    return prisma.priceListItem.delete({ where: { id } });
  }
}
