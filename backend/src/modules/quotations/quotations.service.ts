import { z } from 'zod';
import { DeliveryMethod } from '@prisma/client';
import { QuotationsRepository } from './quotations.repository';
import { OrdersService, TAX_RATE } from '../orders/orders.service';
import { createError } from '../../middleware/errorHandler';

// ── Schemas ───────────────────────────────────────────────────────────────────

export const CreateQuotationSchema = z.object({
  customerId: z.string().uuid(),
  templateId: z.string().uuid().optional(),
  validUntil: z.string().datetime({ offset: true }).or(z.string().date()).optional(),
});

export const AddLineSchema = z.object({
  variantId: z.string().uuid(),
  rentalPeriodId: z.string().uuid(),
  quantity: z.number().int().min(1),
  /** Unit price in INR — auto-filled by frontend from catalog but admin-editable */
  unitPrice: z.number().positive(),
  startDate: z.string().datetime({ offset: true }).or(z.string().date()),
  endDate: z.string().datetime({ offset: true }).or(z.string().date()),
});

export const ConfirmQuotationSchema = z.object({
  paymentMethod: z.enum(['cash', 'card', 'upi', 'bank_transfer']),
  deliveryMethod: z.enum(['SHIPPING', 'STORE_PICKUP']),
  simulateFail: z.boolean().optional(),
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
});

export type CreateQuotationInput = z.infer<typeof CreateQuotationSchema>;
export type AddLineInput = z.infer<typeof AddLineSchema>;
export type ConfirmQuotationInput = z.infer<typeof ConfirmQuotationSchema>;

// ── Service ───────────────────────────────────────────────────────────────────

export class QuotationsService {
  constructor(
    private readonly repo: QuotationsRepository,
    /**
     * Injected OrdersService — gives this service access to the shared
     * confirmOrder() method without duplicating any finalization logic.
     */
    private readonly ordersService: OrdersService,
  ) {}

  getQuotations() {
    return this.repo.findAll();
  }

  async getQuotationById(id: string) {
    const q = await this.repo.findById(id);
    if (!q) throw createError('Quotation not found', 404, 'NOT_FOUND');
    return q;
  }

  async createQuotation(input: CreateQuotationInput, adminId: string) {
    return this.repo.create({
      customerId: input.customerId,
      createdById: adminId,
      templateId: input.templateId,
      validUntil: input.validUntil ? new Date(input.validUntil) : undefined,
    });
  }

  async addLine(quotationId: string, input: AddLineInput) {
    // Validate quotation exists and is still editable
    const q = await this.repo.findById(quotationId);
    if (!q) throw createError('Quotation not found', 404, 'NOT_FOUND');
    if (q.status === 'CONFIRMED' || q.status === 'CANCELLED') {
      throw createError('Cannot modify a confirmed or cancelled quotation', 409, 'INVALID_STATUS');
    }

    const startDate = new Date(input.startDate);
    const endDate = new Date(input.endDate);
    const lineTotal = input.unitPrice * input.quantity;

    return this.repo.addLine(quotationId, {
      variantId: input.variantId,
      rentalPeriodId: input.rentalPeriodId,
      quantity: input.quantity,
      unitPrice: input.unitPrice,
      startDate,
      endDate,
      lineTotal,
    });
  }

  async removeLine(quotationId: string, lineId: string) {
    const q = await this.repo.findById(quotationId);
    if (!q) throw createError('Quotation not found', 404, 'NOT_FOUND');
    if (q.status === 'CONFIRMED' || q.status === 'CANCELLED') {
      throw createError('Cannot modify a confirmed or cancelled quotation', 409, 'INVALID_STATUS');
    }
    return this.repo.removeLine(lineId);
  }

  async sendQuotation(id: string) {
    const q = await this.repo.findById(id);
    if (!q) throw createError('Quotation not found', 404, 'NOT_FOUND');
    if (q.status !== 'DRAFT') throw createError('Only DRAFT quotations can be sent', 409, 'INVALID_STATUS');
    if (q.lines.length === 0) throw createError('Cannot send a quotation with no lines', 422, 'NO_LINES');
    return this.repo.updateStatus(id, 'SENT');
  }

  async cancelQuotation(id: string) {
    const q = await this.repo.findById(id);
    if (!q) throw createError('Quotation not found', 404, 'NOT_FOUND');
    if (q.status === 'CONFIRMED') throw createError('Cannot cancel a confirmed quotation', 409, 'INVALID_STATUS');
    return this.repo.updateStatus(id, 'CANCELLED');
  }

  /**
   * Confirms a quotation by creating a RentalOrder from it.
   *
   * This is Entry Path B (admin offline flow). It:
   *   1. Reads pre-computed QuotationLine prices (no pricelist lookup)
   *   2. Computes totals from line data
   *   3. Calls the SHARED ordersService.confirmOrder() — identical finalization
   *      logic used by Phase 4 portal checkout (just with quotationId set)
   *
   * The $transaction inside confirmOrder() will also flip Quotation.status
   * → CONFIRMED atomically.
   */
  async confirmQuotation(id: string, input: ConfirmQuotationInput) {
    const q = await this.repo.findById(id);
    if (!q) throw createError('Quotation not found', 404, 'NOT_FOUND');
    if (q.status === 'CONFIRMED') throw createError('Quotation already confirmed', 409, 'ALREADY_CONFIRMED');
    if (q.status === 'CANCELLED') throw createError('Cannot confirm a cancelled quotation', 409, 'INVALID_STATUS');
    if (q.lines.length === 0) throw createError('Cannot confirm a quotation with no lines', 422, 'NO_LINES');

    if (input.deliveryMethod === 'SHIPPING' && !input.shippingAddress) {
      throw createError('Shipping address required for delivery orders', 400, 'VALIDATION_ERROR');
    }

    // Build resolved lines from existing QuotationLine data (prices already set)
    const lines = q.lines.map((l) => ({
      variantId: l.variantId,
      rentalPeriodId: l.rentalPeriodId,
      quantity: l.quantity,
      unitPrice: Number(l.unitPrice),
      startDate: l.startDate,
      endDate: l.endDate,
      lineTotal: Number(l.lineTotal),
    }));

    const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
    const taxAmount = Math.round(subtotal * TAX_RATE * 100) / 100;
    const totalAmount = Math.round((subtotal + taxAmount) * 100) / 100;

    // ── SHARED confirmOrder — single source of truth ─────────────────────
    return this.ordersService.confirmOrder({
      customerId: q.customerId,
      quotationId: id,                          // Path B marker
      deliveryMethod: input.deliveryMethod as DeliveryMethod,
      shippingAddress: input.shippingAddress,
      subtotal,
      taxAmount,
      totalAmount,
      paymentMethod: input.paymentMethod,
      simulateFail: input.simulateFail,
      lines,
    });
  }

  // ── Lookup helpers for builder UI ─────────────────────────────────────────

  getPortalUsers() {
    return this.repo.findPortalUsers();
  }

  getTemplates() {
    return this.repo.findTemplates();
  }

  getVariants() {
    return this.repo.findVariantsForLine();
  }

  getRentalPeriods() {
    return this.repo.findRentalPeriods();
  }
}
