import { prisma } from '../../lib/prisma';
import { Decimal } from '@prisma/client/runtime/library';
import { DeliveryMethod, DepositType } from '@prisma/client';

export interface OrderLineInput {
  variantId: string;
  rentalPeriodId: string;
  quantity: number;
  unitPrice: number;
  startDate: Date;
  endDate: Date;
  lineTotal: number;
}

export interface CreateOrderParams {
  customerId: string;
  /** null for Path A (portal checkout); quotation.id for Path B (admin confirm) */
  quotationId: string | null;
  deliveryMethod: DeliveryMethod;
  shippingAddress?: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    phone: string;
  };
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  depositAmount: number;
  depositType: DepositType;
  paymentMethod: string;
  transactionRef: string;
  depositTransactionRef: string;
  lines: OrderLineInput[];
}

export class OrdersRepository {
  /** Fetch global rental settings (deposit rules, default pricelist). */
  getSettings() {
    return prisma.rentalSettings.findFirst({
      include: { defaultPriceList: true, defaultLateFeeRule: true },
    });
  }

  /** Look up pricelist price for a variant + period combination. */
  findPriceListItem(variantId: string, productId: string, rentalPeriodId: string) {
    const now = new Date();
    return prisma.priceListItem.findFirst({
      where: {
        OR: [
          { variantId, rentalPeriodId },
          { productId, variantId: null, rentalPeriodId },
        ],
        priceList: {
          OR: [
            { isDefault: true },
            {
              AND: [
                { validFrom: { lte: now } },
                { validTo: { gte: now } },
              ],
            },
          ],
        },
      },
      include: { rentalPeriod: true },
      orderBy: { pricePerUnit: 'asc' },
    });
  }

  /** Fetch a variant with its product for price-list lookup. */
  findVariant(variantId: string) {
    return prisma.productVariant.findUnique({
      where: { id: variantId },
      include: { product: true },
    });
  }

  /**
   * The core atomic transaction:
   * RentalOrder + RentalOrderLine[] + SecurityDeposit + Payment×2 + Invoice + StockMovement[]
   * If ANY step fails the entire tx rolls back.
   */
  async createOrderTransaction(params: CreateOrderParams) {
    return prisma.$transaction(async (tx) => {
      const orderNo = `ORD-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      const invoiceNo = `INV-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

      // ── 1. Optionally create shipping address ───────────────────────────
      let shippingAddressId: string | null = null;
      if (params.deliveryMethod === 'SHIPPING' && params.shippingAddress) {
        const addr = await tx.address.create({
          data: {
            userId: params.customerId,
            ...params.shippingAddress,
            isDefault: false,
          },
        });
        shippingAddressId = addr.id;
      }

      // ── 2. Create RentalOrder ───────────────────────────────────────────
      const order = await tx.rentalOrder.create({
        data: {
          orderNo,
          quotationId: params.quotationId ?? null,
          customerId: params.customerId,
          status: 'CONFIRMED',
          deliveryMethod: params.deliveryMethod,
          shippingAddressId,
          subtotal: new Decimal(params.subtotal),
          taxAmount: new Decimal(params.taxAmount),
          totalAmount: new Decimal(params.totalAmount),
          lines: {
            create: params.lines.map((l) => ({
              variantId: l.variantId,
              rentalPeriodId: l.rentalPeriodId,
              quantity: l.quantity,
              unitPrice: new Decimal(l.unitPrice),
              startDate: l.startDate,
              endDate: l.endDate,
              lineTotal: new Decimal(l.lineTotal),
            })),
          },
        },
        include: {
          lines: {
            include: {
              variant: { include: { product: { select: { id: true, name: true } } } },
              rentalPeriod: true,
            },
          },
        },
      });

      // ── 3. SecurityDeposit (HELD) ───────────────────────────────────────
      await tx.securityDeposit.create({
        data: {
          orderId: order.id,
          depositType: params.depositType,
          amountHeld: new Decimal(params.depositAmount),
          status: 'HELD',
          history: {
            create: [
              {
                action: 'HELD',
                amount: new Decimal(params.depositAmount),
                note: 'Security deposit collected at checkout',
              },
            ],
          },
        },
      });

      // ── 4. Rental Payment (PAID) ────────────────────────────────────────
      await tx.payment.create({
        data: {
          orderId: order.id,
          userId: params.customerId,
          type: 'RENTAL_PAYMENT',
          amount: new Decimal(params.totalAmount),
          status: 'PAID',
          method: params.paymentMethod,
          transactionRef: params.transactionRef,
          paidAt: new Date(),
        },
      });

      // ── 5. Security Deposit Payment (PAID) ──────────────────────────────
      await tx.payment.create({
        data: {
          orderId: order.id,
          userId: params.customerId,
          type: 'SECURITY_DEPOSIT',
          amount: new Decimal(params.depositAmount),
          status: 'PAID',
          method: params.paymentMethod,
          transactionRef: params.depositTransactionRef,
          paidAt: new Date(),
        },
      });

      // ── 6. Invoice (GENERATED) ──────────────────────────────────────────
      const invoice = await tx.invoice.create({
        data: {
          invoiceNo,
          orderId: order.id,
          subtotal: new Decimal(params.subtotal),
          taxAmount: new Decimal(params.taxAmount),
          totalAmount: new Decimal(params.totalAmount),
          status: 'GENERATED',
          issuedAt: new Date(),
        },
      });

      // ── 7. Stock movements (decrement) ──────────────────────────────────
      for (const line of params.lines) {
        await tx.stockMovement.create({
          data: {
            variantId: line.variantId,
            change: -line.quantity,
            reason: 'PICKUP',
          },
        });
        await tx.productVariant.update({
          where: { id: line.variantId },
          data: { stockQuantity: { decrement: line.quantity } },
        });
      }

      // ── 8. Flip Quotation → CONFIRMED (Path B only) ─────────────────────
      if (params.quotationId) {
        await tx.quotation.update({
          where: { id: params.quotationId },
          data: { status: 'CONFIRMED' },
        });
      }

      return { order, invoice, orderNo, invoiceNo };
    });
  }

  findMyOrders(customerId: string) {
    return prisma.rentalOrder.findMany({
      where: { customerId },
      include: {
        lines: {
          include: {
            variant: { include: { product: { select: { id: true, name: true } } } },
            rentalPeriod: true,
          },
        },
        securityDeposit: { select: { amountHeld: true, status: true } },
        invoice: { select: { invoiceNo: true, status: true } },
        payments: { select: { type: true, amount: true, status: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  findMyOrderById(id: string, customerId: string) {
    return prisma.rentalOrder.findFirst({
      where: { id, customerId },
      include: {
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
        },
        securityDeposit: { include: { history: true } },
        invoice: true,
        payments: true,
        shippingAddress: true,
      },
    });
  }

  findAllOrders() {
    return prisma.rentalOrder.findMany({
      include: {
        customer: { select: { id: true, firstName: true, lastName: true, email: true } },
        lines: {
          include: {
            variant: { include: { product: { select: { id: true, name: true } } } },
            rentalPeriod: true,
          },
        },
        securityDeposit: { select: { amountHeld: true, status: true } },
        invoice: { select: { invoiceNo: true, status: true } },
        payments: { select: { type: true, amount: true, status: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
