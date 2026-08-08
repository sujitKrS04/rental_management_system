import { prisma } from '../../lib/prisma';

/**
 * CatalogRepository — public read-only product data.
 * Returns products with variants and pricelist pricing from the
 * currently active (default or time-scoped) pricelist.
 */
export class CatalogRepository {
  private activePriceListFilter() {
    const now = new Date();
    return {
      OR: [
        { isDefault: true },
        {
          AND: [
            { validFrom: { lte: now } },
            { validTo: { gte: now } },
          ],
        },
      ],
    };
  }

  findAllProducts() {
    return prisma.product.findMany({
      include: {
        variants: {
          include: {
            attributeValues: {
              include: { attributeValue: { include: { attribute: true } } },
            },
          },
          orderBy: { sku: 'asc' },
        },
        priceListItems: {
          where: { priceList: this.activePriceListFilter() },
          include: {
            rentalPeriod: true,
            variant: { select: { id: true, sku: true } },
          },
          orderBy: { pricePerUnit: 'asc' },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  findProductById(id: string) {
    return prisma.product.findUnique({
      where: { id },
      include: {
        variants: {
          include: {
            attributeValues: {
              include: { attributeValue: { include: { attribute: true } } },
            },
          },
          orderBy: { sku: 'asc' },
        },
        priceListItems: {
          where: { priceList: this.activePriceListFilter() },
          include: {
            rentalPeriod: true,
            variant: { select: { id: true, sku: true } },
            priceList: { select: { id: true, name: true, isDefault: true } },
          },
          orderBy: { pricePerUnit: 'asc' },
        },
      },
    });
  }

  findRentalPeriods() {
    return prisma.rentalPeriod.findMany({
      orderBy: [{ unit: 'asc' }, { duration: 'asc' }],
    });
  }
}
