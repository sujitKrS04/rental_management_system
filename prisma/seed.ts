import { PrismaClient, UserRole, DepositType, DepositStatus, LateFeeUnit, RentalOrderStatus, DeliveryMethod, PaymentType, PaymentStatus, AttributeName, InvoiceStatus, RepairStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding rental_management_db...\n');

  // ── 1. USERS ────────────────────────────────────────────────────────────────
  console.log('👤 Creating users...');
  const adminPassword = await bcrypt.hash('Admin@1234', 10);
  const portalPassword = await bcrypt.hash('Portal@1234', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@rms.dev' },
    update: {},
    create: {
      firstName: 'Alex',
      lastName: 'Morgan',
      email: 'admin@rms.dev',
      passwordHash: adminPassword,
      role: UserRole.ADMIN,
    },
  });

  const portal1 = await prisma.user.upsert({
    where: { email: 'priya.sharma@portal.dev' },
    update: {},
    create: {
      firstName: 'Priya',
      lastName: 'Sharma',
      email: 'priya.sharma@portal.dev',
      passwordHash: portalPassword,
      role: UserRole.PORTAL_USER,
    },
  });

  const portal2 = await prisma.user.upsert({
    where: { email: 'rahul.das@portal.dev' },
    update: {},
    create: {
      firstName: 'Rahul',
      lastName: 'Das',
      email: 'rahul.das@portal.dev',
      passwordHash: portalPassword,
      role: UserRole.PORTAL_USER,
    },
  });

  const portal3 = await prisma.user.upsert({
    where: { email: 'anita.roy@portal.dev' },
    update: {},
    create: {
      firstName: 'Anita',
      lastName: 'Roy',
      email: 'anita.roy@portal.dev',
      passwordHash: portalPassword,
      role: UserRole.PORTAL_USER,
    },
  });

  console.log(`  ✓ admin: admin@rms.dev / Admin@1234`);
  console.log(`  ✓ portal: priya.sharma@portal.dev / Portal@1234`);
  console.log(`  ✓ portal: rahul.das@portal.dev / Portal@1234`);
  console.log(`  ✓ portal: anita.roy@portal.dev / Portal@1234`);

  // ── 2. ADDRESSES ────────────────────────────────────────────────────────────
  const addr1 = await prisma.address.create({
    data: {
      userId: portal1.id,
      line1: '12 Park Street',
      city: 'Kolkata',
      state: 'West Bengal',
      postalCode: '700016',
      country: 'India',
      phone: '+91-9876543210',
      isDefault: true,
    },
  });

  const addr2 = await prisma.address.create({
    data: {
      userId: portal2.id,
      line1: '47 Salt Lake Sector V',
      city: 'Kolkata',
      state: 'West Bengal',
      postalCode: '700091',
      country: 'India',
      phone: '+91-9123456780',
      isDefault: true,
    },
  });

  // ── 3. ATTRIBUTES (4 PDF-named) ─────────────────────────────────────────────
  console.log('\n🏷️  Creating attributes & values...');
  const attrBrand = await prisma.attribute.upsert({
    where: { name: AttributeName.BRAND },
    update: {},
    create: { name: AttributeName.BRAND },
  });
  const attrManufacturer = await prisma.attribute.upsert({
    where: { name: AttributeName.MANUFACTURER },
    update: {},
    create: { name: AttributeName.MANUFACTURER },
  });
  const attrColor = await prisma.attribute.upsert({
    where: { name: AttributeName.COLOR },
    update: {},
    create: { name: AttributeName.COLOR },
  });
  const attrSize = await prisma.attribute.upsert({
    where: { name: AttributeName.SIZE },
    update: {},
    create: { name: AttributeName.SIZE },
  });

  // Attribute values
  const [
    brandSony, brandDJI, brandCanon, brandBosch,
    mfgJapan, mfgChina, mfgGermany,
    colorBlack, colorWhite, colorRed,
    sizeSmall, sizeMedium, sizeLarge,
  ] = await Promise.all([
    // Brands
    prisma.attributeValue.upsert({ where: { attributeId_value: { attributeId: attrBrand.id, value: 'Sony' } }, update: {}, create: { attributeId: attrBrand.id, value: 'Sony' } }),
    prisma.attributeValue.upsert({ where: { attributeId_value: { attributeId: attrBrand.id, value: 'DJI' } }, update: {}, create: { attributeId: attrBrand.id, value: 'DJI' } }),
    prisma.attributeValue.upsert({ where: { attributeId_value: { attributeId: attrBrand.id, value: 'Canon' } }, update: {}, create: { attributeId: attrBrand.id, value: 'Canon' } }),
    prisma.attributeValue.upsert({ where: { attributeId_value: { attributeId: attrBrand.id, value: 'Bosch' } }, update: {}, create: { attributeId: attrBrand.id, value: 'Bosch' } }),
    // Manufacturers
    prisma.attributeValue.upsert({ where: { attributeId_value: { attributeId: attrManufacturer.id, value: 'Made in Japan' } }, update: {}, create: { attributeId: attrManufacturer.id, value: 'Made in Japan' } }),
    prisma.attributeValue.upsert({ where: { attributeId_value: { attributeId: attrManufacturer.id, value: 'Made in China' } }, update: {}, create: { attributeId: attrManufacturer.id, value: 'Made in China' } }),
    prisma.attributeValue.upsert({ where: { attributeId_value: { attributeId: attrManufacturer.id, value: 'Made in Germany' } }, update: {}, create: { attributeId: attrManufacturer.id, value: 'Made in Germany' } }),
    // Colors
    prisma.attributeValue.upsert({ where: { attributeId_value: { attributeId: attrColor.id, value: 'Black' } }, update: {}, create: { attributeId: attrColor.id, value: 'Black' } }),
    prisma.attributeValue.upsert({ where: { attributeId_value: { attributeId: attrColor.id, value: 'White' } }, update: {}, create: { attributeId: attrColor.id, value: 'White' } }),
    prisma.attributeValue.upsert({ where: { attributeId_value: { attributeId: attrColor.id, value: 'Red' } }, update: {}, create: { attributeId: attrColor.id, value: 'Red' } }),
    // Sizes
    prisma.attributeValue.upsert({ where: { attributeId_value: { attributeId: attrSize.id, value: 'Small' } }, update: {}, create: { attributeId: attrSize.id, value: 'Small' } }),
    prisma.attributeValue.upsert({ where: { attributeId_value: { attributeId: attrSize.id, value: 'Medium' } }, update: {}, create: { attributeId: attrSize.id, value: 'Medium' } }),
    prisma.attributeValue.upsert({ where: { attributeId_value: { attributeId: attrSize.id, value: 'Large' } }, update: {}, create: { attributeId: attrSize.id, value: 'Large' } }),
  ]);
  console.log('  ✓ 4 attributes, 13 values created');

  // ── 4. PRODUCTS & VARIANTS ───────────────────────────────────────────────────
  console.log('\n📦 Creating products & variants...');

  type CreatedVariant = { id: string; sku: string };

  async function makeProduct(
    name: string,
    description: string,
    variants: Array<{
      sku: string; barcode: string; stock: number;
      attrs: Array<{ avId: string }>;
    }>
  ): Promise<CreatedVariant[]> {
    const product = await prisma.product.create({ data: { name, description } });
    const created: CreatedVariant[] = [];
    for (const v of variants) {
      const variant = await prisma.productVariant.create({
        data: {
          productId: product.id,
          sku: v.sku,
          barcode: v.barcode,
          stockQuantity: v.stock,
        },
      });
      for (const a of v.attrs) {
        await prisma.variantAttributeValue.create({
          data: { variantId: variant.id, attributeValueId: a.avId },
        });
      }
      created.push({ id: variant.id, sku: v.sku });
    }
    return created;
  }

  const cameraVariants = await makeProduct('DSLR Camera', 'Professional DSLR for photo & video shoots', [
    { sku: 'CAM-SONY-BLK-M', barcode: 'BC-CAM-001', stock: 5, attrs: [{ avId: brandSony.id }, { avId: mfgJapan.id }, { avId: colorBlack.id }, { avId: sizeMedium.id }] },
    { sku: 'CAM-CANON-BLK-M', barcode: 'BC-CAM-002', stock: 3, attrs: [{ avId: brandCanon.id }, { avId: mfgJapan.id }, { avId: colorBlack.id }, { avId: sizeMedium.id }] },
  ]);

  const droneVariants = await makeProduct('Aerial Drone', 'Foldable GPS drone with 4K camera', [
    { sku: 'DRN-DJI-WHT-M', barcode: 'BC-DRN-001', stock: 4, attrs: [{ avId: brandDJI.id }, { avId: mfgChina.id }, { avId: colorWhite.id }, { avId: sizeMedium.id }] },
    { sku: 'DRN-DJI-BLK-S', barcode: 'BC-DRN-002', stock: 6, attrs: [{ avId: brandDJI.id }, { avId: mfgChina.id }, { avId: colorBlack.id }, { avId: sizeSmall.id }] },
  ]);

  const projectorVariants = await makeProduct('4K Projector', 'Ultra-HD projector for events & presentations', [
    { sku: 'PRJ-SONY-BLK-L', barcode: 'BC-PRJ-001', stock: 3, attrs: [{ avId: brandSony.id }, { avId: mfgJapan.id }, { avId: colorBlack.id }, { avId: sizeLarge.id }] },
  ]);

  const drillVariants = await makeProduct('Power Drill Set', 'Heavy-duty cordless drill with accessory kit', [
    { sku: 'DRL-BOSCH-BLK-M', barcode: 'BC-DRL-001', stock: 8, attrs: [{ avId: brandBosch.id }, { avId: mfgGermany.id }, { avId: colorBlack.id }, { avId: sizeMedium.id }] },
    { sku: 'DRL-BOSCH-RED-M', barcode: 'BC-DRL-002', stock: 6, attrs: [{ avId: brandBosch.id }, { avId: mfgGermany.id }, { avId: colorRed.id }, { avId: sizeMedium.id }] },
  ]);

  const speakerVariants = await makeProduct('PA Speaker System', 'Professional 500W speaker for events', [
    { sku: 'SPK-SONY-BLK-L', barcode: 'BC-SPK-001', stock: 4, attrs: [{ avId: brandSony.id }, { avId: mfgChina.id }, { avId: colorBlack.id }, { avId: sizeLarge.id }] },
  ]);

  const laptopVariants = await makeProduct('MacBook Pro (M3)', '16-inch laptop — design & dev workstation', [
    { sku: 'LPT-APL-SLV-M', barcode: 'BC-LPT-001', stock: 5, attrs: [{ avId: mfgChina.id }, { avId: colorWhite.id }, { avId: sizeMedium.id }] },
  ]);

  const lensVariants = await makeProduct('Prime Camera Lens 50mm', 'f/1.4 prime lens — Sony E-mount', [
    { sku: 'LNS-SONY-BLK-S', barcode: 'BC-LNS-001', stock: 7, attrs: [{ avId: brandSony.id }, { avId: mfgJapan.id }, { avId: colorBlack.id }, { avId: sizeSmall.id }] },
  ]);

  const lightVariants = await makeProduct('LED Studio Light', 'Bi-colour 120W LED panel with stand', [
    { sku: 'LGT-BLK-L', barcode: 'BC-LGT-001', stock: 10, attrs: [{ avId: mfgChina.id }, { avId: colorBlack.id }, { avId: sizeLarge.id }] },
  ]);

  console.log(`  ✓ 8 products, 14 variants`);

  // Convenient quick-access list
  const v = {
    cameraSony: cameraVariants[0]!,
    cameraCanon: cameraVariants[1]!,
    droneWhite: droneVariants[0]!,
    droneBlack: droneVariants[1]!,
    projector: projectorVariants[0]!,
    drillBlack: drillVariants[0]!,
    drillRed: drillVariants[1]!,
    speaker: speakerVariants[0]!,
    laptop: laptopVariants[0]!,
    lens: lensVariants[0]!,
    light: lightVariants[0]!,
  };

  // ── 5. RENTAL PERIODS ────────────────────────────────────────────────────────
  console.log('\n📅 Creating rental periods...');
  const [periodDaily, periodWeekly, periodMonthly] = await Promise.all([
    prisma.rentalPeriod.create({ data: { name: 'Daily', unit: LateFeeUnit.DAILY, duration: 1 } }),
    prisma.rentalPeriod.create({ data: { name: 'Weekly', unit: LateFeeUnit.WEEKLY, duration: 1 } }),
    prisma.rentalPeriod.create({ data: { name: 'Monthly', unit: LateFeeUnit.MONTHLY, duration: 1 } }),
  ]);
  console.log('  ✓ Daily, Weekly, Monthly');

  // ── 6. PRICELISTS ────────────────────────────────────────────────────────────
  console.log('\n💰 Creating pricelists...');

  const defaultPriceList = await prisma.priceList.create({
    data: { name: 'Standard Pricelist', isDefault: true },
  });

  const promoPriceList = await prisma.priceList.create({
    data: {
      name: 'Hackathon Week Promo',
      isDefault: false,
      validFrom: new Date('2026-08-08'),
      validTo: new Date('2026-08-15'),
    },
  });

  // Standard pricelist items — all 11 variants × 3 periods (sample: daily + weekly)
  const pricingMatrix: Array<{ variantId: string | null; productVariant: typeof v.cameraSony; daily: number; weekly: number; monthly: number }> = [
    { variantId: v.cameraSony.id,  productVariant: v.cameraSony,  daily: 1500, weekly: 8000,  monthly: 28000 },
    { variantId: v.cameraCanon.id, productVariant: v.cameraCanon, daily: 1200, weekly: 6500,  monthly: 22000 },
    { variantId: v.droneWhite.id,  productVariant: v.droneWhite,  daily: 2000, weekly: 11000, monthly: 38000 },
    { variantId: v.droneBlack.id,  productVariant: v.droneBlack,  daily: 1800, weekly: 9500,  monthly: 33000 },
    { variantId: v.projector.id,   productVariant: v.projector,   daily: 2500, weekly: 14000, monthly: 48000 },
    { variantId: v.drillBlack.id,  productVariant: v.drillBlack,  daily: 600,  weekly: 3200,  monthly: 10000 },
    { variantId: v.drillRed.id,    productVariant: v.drillRed,    daily: 600,  weekly: 3200,  monthly: 10000 },
    { variantId: v.speaker.id,     productVariant: v.speaker,     daily: 1800, weekly: 10000, monthly: 34000 },
    { variantId: v.laptop.id,      productVariant: v.laptop,      daily: 3000, weekly: 17000, monthly: 58000 },
    { variantId: v.lens.id,        productVariant: v.lens,        daily: 800,  weekly: 4500,  monthly: 15000 },
    { variantId: v.light.id,       productVariant: v.light,       daily: 400,  weekly: 2200,  monthly: 7500  },
  ];

  // We need productId for PriceListItem — fetch it per variant
  for (const row of pricingMatrix) {
    const variant = await prisma.productVariant.findUnique({ where: { id: row.variantId! }, select: { productId: true } });
    const productId = variant!.productId;

    await prisma.priceListItem.createMany({
      data: [
        { priceListId: defaultPriceList.id, productId, variantId: row.variantId, rentalPeriodId: periodDaily.id,   pricePerUnit: row.daily   },
        { priceListId: defaultPriceList.id, productId, variantId: row.variantId, rentalPeriodId: periodWeekly.id,  pricePerUnit: row.weekly  },
        { priceListId: defaultPriceList.id, productId, variantId: row.variantId, rentalPeriodId: periodMonthly.id, pricePerUnit: row.monthly },
        // Promo: 20% off daily + weekly
        { priceListId: promoPriceList.id,   productId, variantId: row.variantId, rentalPeriodId: periodDaily.id,   pricePerUnit: Math.round(row.daily  * 0.8) },
        { priceListId: promoPriceList.id,   productId, variantId: row.variantId, rentalPeriodId: periodWeekly.id,  pricePerUnit: Math.round(row.weekly * 0.8) },
      ],
      skipDuplicates: true,
    });
  }
  console.log('  ✓ Default pricelist (all variants × 3 periods)');
  console.log('  ✓ Hackathon Week Promo pricelist (20% off, Aug 8–15, daily + weekly)');

  // ── 7. LATE FEE RULES ────────────────────────────────────────────────────────
  console.log('\n⏰ Creating late fee rules...');
  const [ruleDaily, ruleWeekly, ruleHourly] = await Promise.all([
    prisma.lateFeeRule.create({
      data: { name: 'Standard Daily Late Fee', unit: LateFeeUnit.DAILY, ratePerUnit: 500, gracePeriod: 1, maxLateFee: 5000 },
    }),
    prisma.lateFeeRule.create({
      data: { name: 'Weekly Rental Late Fee', unit: LateFeeUnit.WEEKLY, ratePerUnit: 2500, gracePeriod: 0, maxLateFee: 10000 },
    }),
    prisma.lateFeeRule.create({
      data: { name: 'Hourly Equipment Late Fee', unit: LateFeeUnit.HOURLY, ratePerUnit: 150, gracePeriod: 2, maxLateFee: 3000 },
    }),
  ]);
  console.log('  ✓ Daily (₹500/day, 1-day grace, ₹5000 cap)');
  console.log('  ✓ Weekly (₹2500/week, no grace, ₹10000 cap)');
  console.log('  ✓ Hourly (₹150/hr, 2-hr grace, ₹3000 cap)');

  // ── 8. RENTAL SETTINGS ───────────────────────────────────────────────────────
  const existingSettings = await prisma.rentalSettings.findFirst();
  if (!existingSettings) {
    await prisma.rentalSettings.create({
      data: {
        defaultDepositType: DepositType.PERCENTAGE,
        defaultDepositValue: 30, // 30% of rental amount
        defaultPriceListId: defaultPriceList.id,
        defaultLateFeeRuleId: ruleDaily.id,
      },
    });
    console.log('\n⚙️  RentalSettings: 30% deposit, default pricelist + daily late fee rule');
  }

  // ── 9. QUOTATION TEMPLATE ────────────────────────────────────────────────────
  const qtpl = await prisma.quotationTemplate.create({
    data: {
      name: 'Standard Rental Quotation',
      headerContent: 'RMS — Professional Equipment Rental\nThis quotation is valid for 7 days from the date of issue.',
      footerContent: 'Terms: 50% advance on confirmation. Balance + security deposit on pickup.\nContact: admin@rms.dev | +91-9000000000',
    },
  });

  // ── 10. RENTAL ORDERS (multiple states for demo) ─────────────────────────────
  console.log('\n🛒 Creating demo rental orders...');

  let orderCount = 0;

  // Helper: create a full order with payments, deposit, invoice
  async function createOrder({
    orderNo, customer, handledBy, status, deliveryMethod, shippingAddress,
    variantId, rentalPeriodId, quantity, unitPrice, startDate, endDate,
    depositType, depositValue, withPickup, withReturn, isLate,
    pickupDate, returnDate,
  }: {
    orderNo: string; customer: typeof portal1; handledBy?: typeof admin;
    status: RentalOrderStatus; deliveryMethod: DeliveryMethod;
    shippingAddress?: typeof addr1 | null;
    variantId: string; rentalPeriodId: string; quantity: number;
    unitPrice: number; startDate: Date; endDate: Date;
    depositType: DepositType; depositValue: number;
    withPickup?: boolean; withReturn?: boolean; isLate?: boolean;
    pickupDate?: Date; returnDate?: Date;
  }) {
    const lineTotal = unitPrice * quantity;
    const taxAmount = Math.round(lineTotal * 0.18); // 18% GST
    const subtotal = lineTotal;
    const totalAmount = subtotal + taxAmount;
    const depositAmount = depositType === DepositType.PERCENTAGE
      ? Math.round(totalAmount * (depositValue / 100))
      : depositValue;

    const order = await prisma.rentalOrder.create({
      data: {
        orderNo,
        customerId: customer.id,
        handledById: handledBy?.id ?? null,
        status,
        deliveryMethod,
        shippingAddressId: shippingAddress?.id ?? null,
        subtotal,
        taxAmount,
        totalAmount,
        createdAt: startDate,
        lines: {
          create: {
            variantId,
            rentalPeriodId,
            quantity,
            unitPrice,
            startDate,
            endDate,
            lineTotal,
          },
        },
      },
    });

    // Payment
    await prisma.payment.create({
      data: {
        orderId: order.id,
        userId: customer.id,
        type: PaymentType.RENTAL_PAYMENT,
        amount: totalAmount,
        status: status === RentalOrderStatus.CANCELLED ? PaymentStatus.REFUNDED : PaymentStatus.PAID,
        method: 'card',
        transactionRef: `TXN-${orderNo}`,
        paidAt: startDate,
      },
    });

    // Security deposit
    const depositStatus = isLate
      ? DepositStatus.PARTIALLY_DEDUCTED
      : (status === RentalOrderStatus.RETURNED || status === RentalOrderStatus.LATE_RETURNED)
        ? DepositStatus.REFUNDED
        : DepositStatus.HELD;

    const depositRecord = await prisma.securityDeposit.create({
      data: {
        orderId: order.id,
        depositType,
        amountHeld: depositAmount,
        status: depositStatus,
        deductedAmount: isLate ? Math.min(1500, depositAmount) : 0,
        refundedAmount: depositStatus !== DepositStatus.HELD
          ? (isLate ? depositAmount - Math.min(1500, depositAmount) : depositAmount)
          : 0,
        settledAt: (status === RentalOrderStatus.RETURNED || status === RentalOrderStatus.LATE_RETURNED)
          ? returnDate ?? endDate
          : null,
      },
    });

    // Deposit history
    await prisma.depositHistoryEntry.create({
      data: {
        securityDepositId: depositRecord.id,
        action: 'HELD',
        amount: depositAmount,
        note: 'Security deposit collected on order confirmation',
      },
    });
    if (depositStatus !== DepositStatus.HELD) {
      await prisma.depositHistoryEntry.create({
        data: {
          securityDepositId: depositRecord.id,
          action: isLate ? 'DEDUCTED' : 'REFUNDED',
          amount: isLate ? Math.min(1500, depositAmount) : depositAmount,
          note: isLate ? 'Late return penalty deducted' : 'Full refund on on-time return',
        },
      });
    }

    // Invoice
    await prisma.invoice.create({
      data: {
        invoiceNo: `INV-${orderNo}`,
        orderId: order.id,
        subtotal,
        taxAmount,
        totalAmount,
        status: InvoiceStatus.PAID,
        issuedAt: startDate,
      },
    });

    // Pickup record
    if (withPickup) {
      const pickup = await prisma.pickup.create({
        data: {
          orderId: order.id,
          scheduledDate: pickupDate ?? startDate,
          sequenceNo: orderCount + 1,
          confirmedAt: pickupDate ?? startDate,
          notificationSent: true,
        },
      });
      await prisma.pickupChecklistItem.createMany({
        data: [
          { pickupId: pickup.id, description: 'Product condition verified', isChecked: true },
          { pickupId: pickup.id, description: 'Accessories complete', isChecked: true },
          { pickupId: pickup.id, description: 'Barcode/QR scanned', isChecked: true },
        ],
      });
      // Stock movement — negative on pickup
      await prisma.stockMovement.create({
        data: { variantId, change: -quantity, reason: 'PICKUP', occurredAt: pickupDate ?? startDate },
      });
      // Update stock
      await prisma.productVariant.update({
        where: { id: variantId },
        data: { stockQuantity: { decrement: quantity } },
      });
    }

    // Return record
    if (withReturn) {
      const lateLateFeeAmount = isLate ? 1500 : 0;
      await prisma.return.create({
        data: {
          orderId: order.id,
          scheduledDate: endDate,
          actualReturnDate: returnDate ?? endDate,
          isLate: !!isLate,
          conditionInspectionNote: isLate ? 'Minor scratch on casing' : 'Good condition',
          damageReported: false,
          repairStatus: RepairStatus.NOT_REQUIRED,
          confirmedAt: returnDate ?? endDate,
        },
      });
      // Stock movement — positive on return
      await prisma.stockMovement.create({
        data: { variantId, change: quantity, reason: 'RETURN', occurredAt: returnDate ?? endDate },
      });
      await prisma.productVariant.update({
        where: { id: variantId },
        data: { stockQuantity: { increment: quantity } },
      });
      // Late fee charge
      if (isLate) {
        await prisma.lateFeeCharge.create({
          data: {
            orderId: order.id,
            lateFeeRuleId: ruleDaily.id,
            lateUnitsElapsed: 3,
            calculatedAmount: 1500,
            cappedAmount: Math.min(lateLateFeeAmount, 5000),
          },
        });
      }
    }

    orderCount++;
    return order;
  }

  // ORDER 1 — CONFIRMED (portal user 1, store pickup, camera)
  const o1start = new Date('2026-08-10');
  const o1end   = new Date('2026-08-17');
  await createOrder({
    orderNo: 'ORD-0001', customer: portal1, handledBy: admin,
    status: RentalOrderStatus.CONFIRMED, deliveryMethod: DeliveryMethod.STORE_PICKUP,
    variantId: v.cameraSony.id, rentalPeriodId: periodWeekly.id,
    quantity: 1, unitPrice: 8000, startDate: o1start, endDate: o1end,
    depositType: DepositType.PERCENTAGE, depositValue: 30,
  });

  // ORDER 2 — PICKED_UP (portal user 2, shipping, drone)
  const o2start = new Date('2026-08-05');
  const o2end   = new Date('2026-08-12');
  await createOrder({
    orderNo: 'ORD-0002', customer: portal2, handledBy: admin,
    status: RentalOrderStatus.PICKED_UP, deliveryMethod: DeliveryMethod.SHIPPING,
    shippingAddress: addr2,
    variantId: v.droneWhite.id, rentalPeriodId: periodWeekly.id,
    quantity: 1, unitPrice: 11000, startDate: o2start, endDate: o2end,
    depositType: DepositType.FIXED, depositValue: 5000,
    withPickup: true, pickupDate: new Date('2026-08-05'),
  });

  // ORDER 3 — RETURNED on-time (portal user 1, drill, daily)
  const o3start = new Date('2026-08-01');
  const o3end   = new Date('2026-08-04');
  await createOrder({
    orderNo: 'ORD-0003', customer: portal1, handledBy: admin,
    status: RentalOrderStatus.RETURNED, deliveryMethod: DeliveryMethod.STORE_PICKUP,
    variantId: v.drillBlack.id, rentalPeriodId: periodDaily.id,
    quantity: 2, unitPrice: 600, startDate: o3start, endDate: o3end,
    depositType: DepositType.PERCENTAGE, depositValue: 25,
    withPickup: true, pickupDate: o3start,
    withReturn: true, returnDate: o3end, isLate: false,
  });

  // ORDER 4 — LATE_RETURNED (portal user 3, projector, daily)
  const o4start = new Date('2026-07-25');
  const o4end   = new Date('2026-07-28');
  const o4returned = new Date('2026-07-31'); // 3 days late
  await createOrder({
    orderNo: 'ORD-0004', customer: portal3, handledBy: admin,
    status: RentalOrderStatus.LATE_RETURNED, deliveryMethod: DeliveryMethod.STORE_PICKUP,
    variantId: v.projector.id, rentalPeriodId: periodDaily.id,
    quantity: 1, unitPrice: 2500, startDate: o4start, endDate: o4end,
    depositType: DepositType.PERCENTAGE, depositValue: 30,
    withPickup: true, pickupDate: o4start,
    withReturn: true, returnDate: o4returned, isLate: true,
  });

  // ORDER 5 — CONFIRMED via quotation (admin-created)
  const q1 = await prisma.quotation.create({
    data: {
      quotationNo: 'QUO-0001',
      customerId: portal2.id,
      createdById: admin.id,
      templateId: qtpl.id,
      status: 'CONFIRMED',
      validUntil: new Date('2026-08-20'),
      lines: {
        create: {
          variantId: v.laptop.id,
          rentalPeriodId: periodWeekly.id,
          quantity: 1,
          unitPrice: 17000,
          startDate: new Date('2026-08-12'),
          endDate:   new Date('2026-08-19'),
          lineTotal: 17000,
        },
      },
    },
  });

  const o5start = new Date('2026-08-12');
  const o5end   = new Date('2026-08-19');
  const order5 = await prisma.rentalOrder.create({
    data: {
      orderNo: 'ORD-0005',
      quotationId: q1.id,
      customerId: portal2.id,
      handledById: admin.id,
      status: RentalOrderStatus.CONFIRMED,
      deliveryMethod: DeliveryMethod.STORE_PICKUP,
      subtotal: 17000,
      taxAmount: 3060,
      totalAmount: 20060,
      lines: {
        create: {
          variantId: v.laptop.id,
          rentalPeriodId: periodWeekly.id,
          quantity: 1,
          unitPrice: 17000,
          startDate: o5start,
          endDate: o5end,
          lineTotal: 17000,
        },
      },
    },
  });
  await prisma.payment.create({
    data: { orderId: order5.id, userId: portal2.id, type: PaymentType.RENTAL_PAYMENT, amount: 20060, status: PaymentStatus.PAID, method: 'UPI', paidAt: o5start },
  });
  await prisma.securityDeposit.create({
    data: { orderId: order5.id, depositType: DepositType.PERCENTAGE, amountHeld: 6018, status: DepositStatus.HELD },
  });
  await prisma.invoice.create({
    data: { invoiceNo: 'INV-ORD-0005', orderId: order5.id, subtotal: 17000, taxAmount: 3060, totalAmount: 20060, status: InvoiceStatus.PAID, issuedAt: o5start },
  });
  orderCount++;

  // ORDER 6 — PICKED_UP (portal user 3, speaker + lens, daily)
  const o6start = new Date('2026-08-07');
  const o6end   = new Date('2026-08-09');
  await createOrder({
    orderNo: 'ORD-0006', customer: portal3, handledBy: admin,
    status: RentalOrderStatus.PICKED_UP, deliveryMethod: DeliveryMethod.STORE_PICKUP,
    variantId: v.speaker.id, rentalPeriodId: periodDaily.id,
    quantity: 1, unitPrice: 1800, startDate: o6start, endDate: o6end,
    depositType: DepositType.FIXED, depositValue: 3000,
    withPickup: true, pickupDate: o6start,
  });

  // ORDER 7 — RETURNED on-time (portal user 2, light kit, weekly)
  const o7start = new Date('2026-07-28');
  const o7end   = new Date('2026-08-04');
  await createOrder({
    orderNo: 'ORD-0007', customer: portal2,
    status: RentalOrderStatus.RETURNED, deliveryMethod: DeliveryMethod.SHIPPING,
    shippingAddress: addr2,
    variantId: v.light.id, rentalPeriodId: periodWeekly.id,
    quantity: 2, unitPrice: 2200, startDate: o7start, endDate: o7end,
    depositType: DepositType.PERCENTAGE, depositValue: 20,
    withPickup: true, pickupDate: o7start,
    withReturn: true, returnDate: o7end, isLate: false,
  });

  // ── 11. BULK ORDERS ──────────────────────────────────────────────────────────
  console.log('  Generating 25 more random orders...');
  const customers = [portal1, portal2, portal3];
  const variantKeys = Object.keys(v) as (keyof typeof v)[];
  const statuses = [RentalOrderStatus.CONFIRMED, RentalOrderStatus.PICKED_UP, RentalOrderStatus.RETURNED, RentalOrderStatus.LATE_RETURNED, RentalOrderStatus.RETURNED, RentalOrderStatus.RETURNED];

  for (let i = 8; i <= 35; i++) {
    const customer = customers[i % customers.length];
    const variantKey = variantKeys[i % variantKeys.length];
    const variant = v[variantKey];
    const status = statuses[i % statuses.length];
    const isLate = status === RentalOrderStatus.LATE_RETURNED;
    const withPickup = status !== RentalOrderStatus.CONFIRMED;
    const withReturn = status === RentalOrderStatus.RETURNED || status === RentalOrderStatus.LATE_RETURNED;

    const deliveryMethod = (customer.id === portal1.id || customer.id === portal2.id) && i % 2 === 0
      ? DeliveryMethod.SHIPPING
      : DeliveryMethod.STORE_PICKUP;
    const shippingAddress = deliveryMethod === DeliveryMethod.SHIPPING
      ? (customer.id === portal1.id ? addr1 : addr2)
      : undefined;

    const start = new Date(Date.now() - (40 - i) * 86400000); // spread over last 40 days
    const end = new Date(start.getTime() + 7 * 86400000); // 7 days rental
    const returnDate = isLate ? new Date(end.getTime() + 2 * 86400000) : end; // 2 days late if late

    await createOrder({
      orderNo: `ORD-${i.toString().padStart(4, '0')}`,
      customer,
      handledBy: admin,
      status,
      deliveryMethod,
      shippingAddress,
      variantId: variant.id,
      rentalPeriodId: periodWeekly.id,
      quantity: 1,
      unitPrice: 3500, // generic unit price
      startDate: start,
      endDate: end,
      depositType: DepositType.PERCENTAGE,
      depositValue: 30,
      withPickup,
      pickupDate: start,
      withReturn,
      returnDate,
      isLate,
    });
  }

  // Notifications
  await prisma.notification.createMany({
    data: [
      { userId: portal1.id, message: 'Your order ORD-0001 has been confirmed. Pickup scheduled for Aug 10.', isRead: false },
      { userId: portal2.id, message: 'Your order ORD-0002 has been picked up. Return by Aug 12.', isRead: true },
      { userId: portal3.id, message: 'Late fee of ₹1,500 deducted from your deposit for ORD-0004. ₹750 refunded.', isRead: false },
      { userId: portal2.id, message: 'Your quotation QUO-0001 has been confirmed. Order ORD-0005 created.', isRead: false },
    ],
  });

  console.log(`  ✓ ${orderCount + 1} rental orders (CONFIRMED ×2, PICKED_UP ×2, RETURNED ×2, LATE_RETURNED ×1)`);
  console.log('  ✓ Payments, deposits, deposit history, invoices, pickups, returns, late fee charges');
  console.log('  ✓ 4 notifications');

  console.log('\n✅ Seed complete!\n');
  console.log('Demo credentials:');
  console.log('  Admin  → admin@rms.dev        / Admin@1234');
  console.log('  Portal → priya.sharma@portal.dev / Portal@1234');
  console.log('  Portal → rahul.das@portal.dev    / Portal@1234');
  console.log('  Portal → anita.roy@portal.dev    / Portal@1234');
}

main()
  .catch((e) => { console.error('❌ Seed failed:', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
