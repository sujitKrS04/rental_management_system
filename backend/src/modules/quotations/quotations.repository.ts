import { prisma } from '../../lib/prisma';
import { Decimal } from '@prisma/client/runtime/library';
import { QuotationStatus, UserRole } from '@prisma/client';

export interface CreateQuotationData {
  customerId: string;
  createdById: string;
  templateId?: string;
  validUntil?: Date;
}

export interface AddLineData {
  variantId: string;
  rentalPeriodId: string;
  quantity: number;
  unitPrice: number;
  startDate: Date;
  endDate: Date;
  lineTotal: number;
}

export class QuotationsRepository {
  findAll() {
    return prisma.quotation.findMany({
      include: {
        customer: { select: { id: true, firstName: true, lastName: true, email: true } },
        createdBy: { select: { id: true, firstName: true, lastName: true } },
        template: { select: { id: true, name: true } },
        lines: { select: { id: true } }, // count only on list view
        rentalOrder: { select: { id: true, orderNo: true, status: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  findById(id: string) {
    return prisma.quotation.findUnique({
      where: { id },
      include: {
        customer: { select: { id: true, firstName: true, lastName: true, email: true } },
        createdBy: { select: { id: true, firstName: true, lastName: true } },
        template: true,
        lines: {
          include: {
            variant: {
              include: {
                product: { select: { id: true, name: true } },
                attributeValues: {
                  include: { attributeValue: { include: { attribute: true } } },
                },
              },
            },
            rentalPeriod: true,
          },
          orderBy: { startDate: 'asc' },
        },
        rentalOrder: { select: { id: true, orderNo: true, status: true } },
      },
    });
  }

  create(data: CreateQuotationData) {
    const quotationNo = `QUO-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    return prisma.quotation.create({
      data: {
        quotationNo,
        customerId: data.customerId,
        createdById: data.createdById,
        templateId: data.templateId ?? null,
        validUntil: data.validUntil ?? null,
        status: 'DRAFT',
      },
    });
  }

  addLine(quotationId: string, data: AddLineData) {
    return prisma.quotationLine.create({
      data: {
        quotationId,
        variantId: data.variantId,
        rentalPeriodId: data.rentalPeriodId,
        quantity: data.quantity,
        unitPrice: new Decimal(data.unitPrice),
        startDate: data.startDate,
        endDate: data.endDate,
        lineTotal: new Decimal(data.lineTotal),
      },
      include: {
        variant: { include: { product: { select: { id: true, name: true } } } },
        rentalPeriod: true,
      },
    });
  }

  removeLine(lineId: string) {
    return prisma.quotationLine.delete({ where: { id: lineId } });
  }

  updateStatus(id: string, status: QuotationStatus) {
    return prisma.quotation.update({ where: { id }, data: { status } });
  }

  findPortalUsers() {
    return prisma.user.findMany({
      where: { role: UserRole.PORTAL_USER },
      select: { id: true, firstName: true, lastName: true, email: true },
      orderBy: { firstName: 'asc' },
    });
  }

  findTemplates() {
    return prisma.quotationTemplate.findMany({
      select: { id: true, name: true, headerContent: true, footerContent: true },
      orderBy: { name: 'asc' },
    });
  }

  findVariantsForLine() {
    return prisma.productVariant.findMany({
      where: { stockQuantity: { gt: 0 } },
      include: {
        product: { select: { id: true, name: true } },
        attributeValues: { include: { attributeValue: { include: { attribute: true } } } },
      },
      orderBy: { sku: 'asc' },
    });
  }

  findRentalPeriods() {
    return prisma.rentalPeriod.findMany({ orderBy: [{ unit: 'asc' }, { duration: 'asc' }] });
  }
}
