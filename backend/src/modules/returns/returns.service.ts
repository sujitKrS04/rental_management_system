import { prisma } from '../../lib/prisma';
import { createNotification } from '../notifications/notifications.service';

// ── Input Types ───────────────────────────────────────────────────────────────

export interface CreateReturnInput {
  orderId: string;
  actualReturnDate: string; // ISO string
  conditionInspectionNote?: string;
  damageReported: boolean;
  damageDescription?: string;
  missingAccessoriesNote?: string;
  repairStatus: 'NOT_REQUIRED' | 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
}

export interface SettleDepositInput {
  returnId: string;
  lateFeeRuleId?: string; // admin can override which rule to apply
}

// ── Read Queries ──────────────────────────────────────────────────────────────

export async function findReturnableOrders() {
  return prisma.rentalOrder.findMany({
    where: {
      status: { in: ['PICKED_UP', 'RETURNED', 'LATE_RETURNED'] },
    },
    include: {
      customer: { select: { id: true, firstName: true, lastName: true, email: true } },
      handledBy: { select: { id: true, firstName: true, lastName: true } },
      lines: {
        include: {
          variant: {
            include: {
              product: { select: { id: true, name: true } },
              attributeValues: { include: { attributeValue: { include: { attribute: true } } } },
            },
          },
          rentalPeriod: true,
        },
      },
      securityDeposit: { include: { history: { orderBy: { createdAt: 'asc' } } } },
      invoice: true,
      productReturn: true,
      lateFeeCharges: { include: { lateFeeRule: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function findReturnById(returnId: string) {
  return prisma.return.findUnique({
    where: { id: returnId },
    include: {
      order: {
        include: {
          customer: { select: { id: true, firstName: true, lastName: true, email: true } },
          handledBy: { select: { id: true, firstName: true, lastName: true } },
          lines: {
            include: {
              variant: {
                include: {
                  product: { select: { id: true, name: true } },
                },
              },
              rentalPeriod: true,
            },
          },
          securityDeposit: {
            include: { history: { orderBy: { createdAt: 'asc' } } },
          },
          invoice: true,
          lateFeeCharges: { include: { lateFeeRule: true } },
        },
      },
    },
  });
}

export async function findOrderForReturn(orderId: string) {
  return prisma.rentalOrder.findUnique({
    where: { id: orderId },
    include: {
      customer: { select: { id: true, firstName: true, lastName: true, email: true } },
      lines: {
        include: {
          variant: { include: { product: { select: { id: true, name: true } } } },
          rentalPeriod: true,
        },
      },
      securityDeposit: { include: { history: { orderBy: { createdAt: 'asc' } } } },
      invoice: true,
      productReturn: true,
      lateFeeCharges: { include: { lateFeeRule: true } },
    },
  });
}

export async function findLateFeeRules() {
  return prisma.lateFeeRule.findMany({ orderBy: { createdAt: 'asc' } });
}

export async function findDefaultLateFeeRule() {
  const settings = await prisma.rentalSettings.findFirst({
    include: { defaultLateFeeRule: true },
  });
  return settings?.defaultLateFeeRule ?? null;
}

// ── Step 1: Create Return (Inspection Only — Deposit Stays HELD) ──────────────

export async function createReturn(input: CreateReturnInput) {
  const order = await findOrderForReturn(input.orderId);

  if (!order) {
    throw new Error('Rental order not found');
  }
  if (order.status !== 'PICKED_UP') {
    throw new Error(
      `Cannot create return for order with status '${order.status}'. Order must be PICKED_UP.`,
    );
  }
  if (order.productReturn) {
    throw new Error('A return record already exists for this order.');
  }

  const actualReturnDate = new Date(input.actualReturnDate);

  // Compute isLate: compare actualReturnDate against latest line endDate
  const latestEndDate = order.lines.reduce<Date>((latest, line) => {
    const end = new Date(line.endDate);
    return end > latest ? end : latest;
  }, new Date(0));

  const isLate = actualReturnDate > latestEndDate;

  // Create Return record — deposit remains HELD, nothing settled
  const productReturn = await prisma.return.create({
    data: {
      orderId: input.orderId,
      scheduledDate: latestEndDate,
      actualReturnDate,
      isLate,
      conditionInspectionNote: input.conditionInspectionNote,
      damageReported: input.damageReported,
      damageDescription: input.damageReported ? input.damageDescription : null,
      missingAccessoriesNote: input.missingAccessoriesNote,
      repairStatus: input.repairStatus,
    },
    include: {
      order: {
        include: {
          securityDeposit: { include: { history: { orderBy: { createdAt: 'asc' } } } },
          invoice: true,
          lines: {
            include: {
              variant: { include: { product: { select: { id: true, name: true } } } },
              rentalPeriod: true,
            },
          },
          lateFeeCharges: { include: { lateFeeRule: true } },
        },
      },
    },
  });

  // Notify customer that inspection has been received (fire-and-forget)
  void createNotification(
    order.customerId,
    `We\'ve received your return of order ${order.orderNo} and are reviewing it.`,
  ).catch(() => { /* non-critical */ });

  return productReturn;
}

// ── Late Fee Calculation Utility ──────────────────────────────────────────────

function computeLateUnits(
  scheduledDate: Date,
  actualDate: Date,
  unit: string,
): number {
  const diffMs = actualDate.getTime() - scheduledDate.getTime();
  const diffMinutes = diffMs / (1000 * 60);

  switch (unit) {
    case 'HOURLY':  return Math.ceil(diffMinutes / 60);
    case 'DAILY':   return Math.ceil(diffMinutes / (60 * 24));
    case 'WEEKLY':  return Math.ceil(diffMinutes / (60 * 24 * 7));
    case 'MONTHLY': return Math.ceil(diffMinutes / (60 * 24 * 30));
    default:        return Math.ceil(diffMinutes / (60 * 24));
  }
}

// ── Step 2: Settle Deposit (One Atomic $transaction) ──────────────────────────

export async function settleDeposit(input: SettleDepositInput) {
  const returnRecord = await findReturnById(input.returnId);

  if (!returnRecord) {
    throw new Error('Return record not found');
  }

  const { order } = returnRecord;
  const deposit = order.securityDeposit;

  if (!deposit) {
    throw new Error('No security deposit found for this order');
  }

  // Idempotency guard — prevents double-refund on retry/double-click
  if (deposit.status !== 'HELD') {
    throw new Error(
      `Cannot settle deposit with status '${deposit.status}'. Deposit must be HELD.`,
    );
  }

  const invoice = order.invoice;
  if (!invoice) {
    throw new Error('No invoice found for this order');
  }

  const { isLate, scheduledDate, actualReturnDate } = returnRecord;
  const heldAmount = Number(deposit.amountHeld);

  return prisma.$transaction(async (tx) => {
    let newOrderStatus: 'RETURNED' | 'LATE_RETURNED';
    let updatedInvoice;

    if (!isLate) {
      // ── On-Time Branch ───────────────────────────────────────────────────
      newOrderStatus = 'RETURNED';

      // SecurityDeposit → REFUNDED
      await tx.securityDeposit.update({
        where: { id: deposit.id },
        data: {
          status: 'REFUNDED',
          refundedAmount: heldAmount,
          settledAt: new Date(),
        },
      });

      // One DepositHistoryEntry: REFUNDED
      await tx.depositHistoryEntry.create({
        data: {
          securityDepositId: deposit.id,
          action: 'REFUNDED',
          amount: heldAmount,
          note: 'Full deposit refunded — on-time return',
        },
      });

      // Notify customer — inside transaction so it commits atomically
      await tx.notification.create({
        data: {
          userId: order.customerId,
          message: `Your security deposit of ₹${heldAmount.toFixed(2)} has been fully refunded. Thank you!`,
        },
      });

    } else {
      // ── Late Branch ──────────────────────────────────────────────────────
      newOrderStatus = 'LATE_RETURNED';

      // Find late fee rule (prefer override, fallback to org default, then any rule)
      let lateFeeRule: Awaited<ReturnType<typeof prisma.lateFeeRule.findFirst>>;
      if (input.lateFeeRuleId) {
        lateFeeRule = await tx.lateFeeRule.findUnique({
          where: { id: input.lateFeeRuleId },
        });
      } else {
        const settings = await tx.rentalSettings.findFirst({
          include: { defaultLateFeeRule: true },
        });
        lateFeeRule = settings?.defaultLateFeeRule ?? null;
      }

      if (!lateFeeRule) {
        lateFeeRule = await tx.lateFeeRule.findFirst({
          orderBy: { createdAt: 'asc' },
        });
      }

      if (!lateFeeRule) {
        throw new Error(
          'No late fee rule configured. Please configure one in Admin → Late Fee Rules.',
        );
      }

      // Compute late units (after grace period)
      const totalLateUnits = computeLateUnits(
        new Date(scheduledDate),
        new Date(actualReturnDate!),
        lateFeeRule.unit,
      );

      const billableUnits = Math.max(0, totalLateUnits - lateFeeRule.gracePeriod);
      const calculatedAmount = billableUnits * Number(lateFeeRule.ratePerUnit);
      const maxCap = lateFeeRule.maxLateFee ? Number(lateFeeRule.maxLateFee) : Infinity;
      const cappedAmount = Math.min(calculatedAmount, maxCap);

      // Create LateFeeCharge
      await tx.lateFeeCharge.create({
        data: {
          orderId: order.id,
          lateFeeRuleId: lateFeeRule.id,
          lateUnitsElapsed: billableUnits,
          calculatedAmount,
          cappedAmount,
        },
      });

      // Deposit update
      const deductedAmount = Math.min(cappedAmount, heldAmount);
      const refundedAmount = Math.max(0, heldAmount - deductedAmount);

      await tx.securityDeposit.update({
        where: { id: deposit.id },
        data: {
          status: 'PARTIALLY_DEDUCTED',
          deductedAmount,
          refundedAmount,
          settledAt: new Date(),
        },
      });

      // TWO DepositHistoryEntry rows: DEDUCTED then REFUNDED
      await tx.depositHistoryEntry.create({
        data: {
          securityDepositId: deposit.id,
          action: 'DEDUCTED',
          amount: deductedAmount,
          note: `Late fee applied: ${billableUnits} billable ${lateFeeRule.unit.toLowerCase()} unit(s) × ₹${lateFeeRule.ratePerUnit} = ₹${calculatedAmount.toFixed(2)} (capped at ₹${cappedAmount.toFixed(2)})`,
        },
      });

      await tx.depositHistoryEntry.create({
        data: {
          securityDepositId: deposit.id,
          action: 'REFUNDED',
          amount: refundedAmount,
          note: `Remaining balance refunded after late fee deduction`,
        },
      });

      // Notify customer — inside transaction so it commits atomically
      await tx.notification.create({
        data: {
          userId: order.customerId,
          message: `A late fee of ₹${cappedAmount.toFixed(2)} was deducted from your deposit. ₹${refundedAmount.toFixed(2)} has been refunded.`,
        },
      });

      // Update Invoice.totalAmount += cappedAmount
      updatedInvoice = await tx.invoice.update({
        where: { id: invoice.id },
        data: {
          totalAmount: { increment: cappedAmount },
          status: 'GENERATED',
        },
      });
    }

    // Either branch: positive StockMovement for each line
    for (const line of order.lines) {
      await tx.stockMovement.create({
        data: {
          variantId: line.variantId,
          change: line.quantity,
          reason: newOrderStatus === 'RETURNED' ? 'RETURN' : 'LATE_RETURN',
        },
      });

      // Increment variant stockQuantity
      await tx.productVariant.update({
        where: { id: line.variantId },
        data: { stockQuantity: { increment: line.quantity } },
      });
    }

    // Update Return record confirmedAt
    const confirmedReturn = await tx.return.update({
      where: { id: returnRecord.id },
      data: { confirmedAt: new Date() },
    });

    // Update RentalOrder.status → RETURNED or LATE_RETURNED
    const updatedOrder = await tx.rentalOrder.update({
      where: { id: order.id },
      data: { status: newOrderStatus },
      include: {
        customer: { select: { id: true, firstName: true, lastName: true, email: true } },
        securityDeposit: { include: { history: { orderBy: { createdAt: 'asc' } } } },
        invoice: true,
        lateFeeCharges: { include: { lateFeeRule: true } },
        productReturn: true,
      },
    });

    return {
      order: updatedOrder,
      productReturn: confirmedReturn,
      invoice: updatedInvoice ?? invoice,
      isLate,
    };
  });
}
