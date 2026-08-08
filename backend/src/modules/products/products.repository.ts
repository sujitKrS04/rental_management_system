import { prisma } from '../../lib/prisma';

export class ProductsRepository {
  findAll() {
    return prisma.product.findMany({
      include: {
        variants: {
          include: {
            attributeValues: {
              include: { attributeValue: { include: { attribute: true } } },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
        _count: { select: { variants: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  findById(id: string) {
    return prisma.product.findUnique({
      where: { id },
      include: {
        variants: {
          include: {
            attributeValues: {
              include: { attributeValue: { include: { attribute: true } } },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
  }

  create(data: { name: string; description?: string }) {
    return prisma.product.create({ data });
  }

  update(id: string, data: { name?: string; description?: string }) {
    return prisma.product.update({ where: { id }, data });
  }

  delete(id: string) {
    return prisma.product.delete({ where: { id } });
  }

  // ── Variants ──────────────────────────────────────────────────────────────

  async createVariant(data: {
    productId: string;
    sku: string;
    barcode?: string;
    stockQuantity?: number;
    attributeValueIds?: string[];
  }) {
    const { attributeValueIds = [], ...variantData } = data;
    return prisma.productVariant.create({
      data: {
        ...variantData,
        attributeValues:
          attributeValueIds.length > 0
            ? {
                create: attributeValueIds.map((avId) => ({
                  attributeValueId: avId,
                })),
              }
            : undefined,
      },
      include: {
        attributeValues: {
          include: { attributeValue: { include: { attribute: true } } },
        },
      },
    });
  }

  async updateVariant(
    id: string,
    data: {
      sku?: string;
      barcode?: string;
      stockQuantity?: number;
    },
  ) {
    return prisma.productVariant.update({
      where: { id },
      data,
      include: {
        attributeValues: {
          include: { attributeValue: { include: { attribute: true } } },
        },
      },
    });
  }

  deleteVariant(id: string) {
    return prisma.productVariant.delete({ where: { id } });
  }

  // ── Attributes ────────────────────────────────────────────────────────────

  findAllAttributes() {
    return prisma.attribute.findMany({
      include: { values: { orderBy: { value: 'asc' } } },
      orderBy: { name: 'asc' },
    });
  }

  createAttributeValue(attributeId: string, value: string) {
    return prisma.attributeValue.create({
      data: { attributeId, value },
      include: { attribute: true },
    });
  }
}
