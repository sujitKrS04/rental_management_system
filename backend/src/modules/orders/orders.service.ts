import { z } from 'zod';
import { LateFeeUnit, DepositType, DeliveryMethod } from '@prisma/client';
import { OrdersRepository, OrderLineInput } from './orders.repository';
import { createError } from '../../middleware/errorHandler';

export const TAX_RATE = 0.18; // 18% GST — exported so QuotationsService can reuse
export const DEFAULT_DEPOSIT_PERCENT = 20; // fallback when no RentalSettings row exists

export const CreateOrderSchema = z.object({
  lines: z
    .array(
      z.object({
        variantId: z.string().uuid(),
        rentalPeriodId: z.string().uuid(),
        quantity: z.number().int().min(1),
        numberOfPeriods: z.number().int().min(1),
        startDate: z.string().datetime({ offset: true }).or(z.string().date()),
      }),
    )
    .min(1),
  deliveryMethod: z.enum(['SHIPPING', 'STORE_PICKUP']),
  shippingAddress: z
    .object({
      line1: z.string().min(1),
      line2: z.string().optional(),
      city: z.string().min(1),
      state: z.string().min(1),
      postalCode: z.string().min(1),
      country: z.string().min(1),
      phone: z.string().min(1),
    })
    .optional(),
  paymentMethod: z.string().min(1),
  simulateFail: z.boolean().optional(),
});

export type CreateOrderInput = z.infer<typeof CreateOrderSchema>;

// ── Shared confirm params ─────────────────────────────────────────────────────

/**
 * Parameters for the shared confirmOrder() method.
 * Used by:
 *   - createOrder()         (Phase 4, portal checkout, quotationId = null)
 *   - confirmQuotation()    (Phase 5, admin offline flow, quotationId = quotation.id)
 */
export interface ConfirmOrderParams {
  customerId: string;
  /** null for Path A; quotation.id for Path B */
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
  paymentMethod: string;
  simulateFail?: boolean;
  lines: OrderLineInput[];
}

export interface OrderConfirmResult {
  orderId: string;
  orderNo: string;
  invoiceNo: string;
  invoiceId: string;
  totalAmount: number;
  depositAmount: number;
}

// ── Date arithmetic ───────────────────────────────────────────────────────────

function addPeriods(start: Date, unit: LateFeeUnit, duration: number, count: number): Date {
  const total = duration * count;
  const d = new Date(start);
  switch (unit) {
    case 'HOURLY':  d.setHours(d.getHours() + total);     break;
    case 'DAILY':   d.setDate(d.getDate() + total);        break;
    case 'WEEKLY':  d.setDate(d.getDate() + total * 7);    break;
    case 'MONTHLY': d.setMonth(d.getMonth() + total);      break;
  }
  return d;
}

// ── Mock payment gateway ──────────────────────────────────────────────────────

async function mockGateway(
  _amount: number,
  _method: string,
  simulateFail = false,
): Promise<{ transactionRef: string }> {
  await new Promise((r) => setTimeout(r, 40));
  if (simulateFail) throw createError('Payment declined by gateway (simulated)', 402, 'PAYMENT_FAILED');
  const ref = `TXN-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  return { transactionRef: ref };
}

// ── Service ───────────────────────────────────────────────────────────────────

export class OrdersService {
  constructor(private readonly repo: OrdersRepository) {}

  /**
   * SHARED — single source of truth for atomic order finalization.
   *
   * Called by:
   *   - createOrder()         (Phase 4, Path A — portal self-checkout)
   *   - QuotationsService.confirmQuotation()  (Phase 5, Path B — admin offline)
   *
   * Responsibilities:
   *   1. Compute deposit from RentalSettings (or 20% fallback)
   *   2. Call mock payment gateway ×2 (rental + deposit)
   *   3. Delegate to repo.$transaction (creates Order + Lines + Deposit + Payments + Invoice + Stock)
   */
  async confirmOrder(params: ConfirmOrderParams): Promise<OrderConfirmResult> {
    // ── Compute security deposit ─────────────────────────────────────────
    const settings = await this.repo.getSettings();
    let depositAmount: number;
    let depositType: DepositType;

    if (settings) {
      depositType = settings.defaultDepositType;
      depositAmount = depositType === 'PERCENTAGE'
        ? Math.round(params.totalAmount * (Number(settings.defaultDepositValue) / 100) * 100) / 100
        : Number(settings.defaultDepositValue);
    } else {
      depositType = 'PERCENTAGE';
      depositAmount = Math.round(params.totalAmount * (DEFAULT_DEPOSIT_PERCENT / 100) * 100) / 100;
    }

    // ── Mock gateway ─────────────────────────────────────────────────────
    const [{ transactionRef }, { transactionRef: depositTransactionRef }] = await Promise.all([
      mockGateway(params.totalAmount, params.paymentMethod, params.simulateFail),
      mockGateway(depositAmount, params.paymentMethod, false),
    ]);

    // ── Atomic $transaction ──────────────────────────────────────────────
    const result = await this.repo.createOrderTransaction({
      customerId: params.customerId,
      quotationId: params.quotationId,
      deliveryMethod: params.deliveryMethod,
      shippingAddress: params.shippingAddress,
      subtotal: params.subtotal,
      taxAmount: params.taxAmount,
      totalAmount: params.totalAmount,
      depositAmount,
      depositType,
      paymentMethod: params.paymentMethod,
      transactionRef,
      depositTransactionRef,
      lines: params.lines,
    });

    return {
      orderId: result.order.id,
      orderNo: result.orderNo,
      invoiceNo: result.invoiceNo,
      invoiceId: result.invoice.id,
      totalAmount: params.totalAmount,
      depositAmount,
    };
  }

  // ── Phase 4: Portal self-checkout ─────────────────────────────────────────

  async createOrder(input: CreateOrderInput, customerId: string) {
    if (input.deliveryMethod === 'SHIPPING' && !input.shippingAddress) {
      throw createError('Shipping address is required for delivery orders', 400, 'VALIDATION_ERROR');
    }

    // ── Resolve pricelist prices & validate stock ──────────────────────
    const resolvedLines = await Promise.all(
      input.lines.map(async (line) => {
        const variant = await this.repo.findVariant(line.variantId);
        if (!variant) throw createError(`Variant ${line.variantId} not found`, 404, 'NOT_FOUND');
        if (variant.stockQuantity < line.quantity) {
          throw createError(
            `Insufficient stock for ${variant.sku}: available ${variant.stockQuantity}`,
            409,
            'OUT_OF_STOCK',
          );
        }

        const priceItem = await this.repo.findPriceListItem(
          line.variantId,
          variant.productId,
          line.rentalPeriodId,
        );
        if (!priceItem) {
          throw createError(
            `No pricing found for variant ${variant.sku} with the selected rental period`,
            422,
            'NO_PRICING',
          );
        }

        const unitPrice = Number(priceItem.pricePerUnit);
        const startDate = new Date(line.startDate);
        const endDate = addPeriods(
          startDate,
          priceItem.rentalPeriod.unit,
          priceItem.rentalPeriod.duration,
          line.numberOfPeriods,
        );
        const lineTotal = unitPrice * line.quantity * line.numberOfPeriods;

        return { variantId: line.variantId, rentalPeriodId: line.rentalPeriodId, quantity: line.quantity, unitPrice, startDate, endDate, lineTotal };
      }),
    );

    const subtotal = resolvedLines.reduce((s, l) => s + l.lineTotal, 0);
    const taxAmount = Math.round(subtotal * TAX_RATE * 100) / 100;
    const totalAmount = Math.round((subtotal + taxAmount) * 100) / 100;

    // ── Delegate to shared confirmOrder ───────────────────────────────
    return this.confirmOrder({
      customerId,
      quotationId: null,           // Path A — no quotation
      deliveryMethod: input.deliveryMethod as DeliveryMethod,
      shippingAddress: input.shippingAddress,
      subtotal,
      taxAmount,
      totalAmount,
      paymentMethod: input.paymentMethod,
      simulateFail: input.simulateFail,
      lines: resolvedLines,
    });
  }

  getMyOrders(customerId: string) {
    return this.repo.findMyOrders(customerId);
  }

  async getMyOrderById(id: string, customerId: string) {
    const order = await this.repo.findMyOrderById(id, customerId);
    if (!order) throw createError('Order not found', 404, 'NOT_FOUND');
    return order;
  }

  getAllOrders() {
    return this.repo.findAllOrders();
  }
}
