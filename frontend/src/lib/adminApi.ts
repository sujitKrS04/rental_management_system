/**
 * adminApi — typed API helpers for the 5 Phase 3 Admin Configuration modules.
 *
 * All functions use the shared `apiRequest` wrapper (JWT auth + auto-refresh).
 *
 * Modules:
 *   productsApi      — Products + Variants + Attributes
 *   pricelistsApi    — PriceLists + PriceListItems
 *   rentalPeriodsApi — RentalPeriods
 *   lateFeesApi      — LateFeeRules
 *   templatesApi     — QuotationTemplates
 */

import { apiRequest } from './api';

// ── Domain types ──────────────────────────────────────────────────────────────

export type LateFeeUnit = 'HOURLY' | 'DAILY' | 'WEEKLY' | 'MONTHLY';

export interface AttributeValue {
  id: string;
  value: string;
  attribute: { id: string; name: string };
}

export interface Attribute {
  id: string;
  name: string;
  values: Omit<AttributeValue, 'attribute'>[];
}

export interface VariantAttributeValue {
  id: string;
  attributeValue: AttributeValue;
}

export interface ProductVariant {
  id: string;
  sku: string;
  barcode: string | null;
  stockQuantity: number;
  productId: string;
  createdAt: string;
  attributeValues: VariantAttributeValue[];
}

export interface Product {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  variants: ProductVariant[];
  _count: { variants: number };
}

export interface PriceListItem {
  id: string;
  pricePerUnit: number;
  product: { id: string; name: string };
  variant: { id: string; sku: string } | null;
  rentalPeriod: { id: string; name: string; unit: LateFeeUnit };
}

export interface PriceList {
  id: string;
  name: string;
  isDefault: boolean;
  validFrom: string | null;
  validTo: string | null;
  createdAt: string;
  items: PriceListItem[];
  _count: { items: number };
}

export interface RentalPeriod {
  id: string;
  name: string;
  unit: LateFeeUnit;
  duration: number;
  createdAt: string;
}

export interface LateFeeRule {
  id: string;
  name: string;
  unit: LateFeeUnit;
  ratePerUnit: number;
  gracePeriod: number;
  maxLateFee: number | null;
  createdAt: string;
}

export interface QuotationTemplate {
  id: string;
  name: string;
  headerContent: string;
  footerContent: string;
  createdAt: string;
}

// ── Products API ──────────────────────────────────────────────────────────────

export const productsApi = {
  list: () =>
    apiRequest<{ data: Product[] }>('/products'),

  create: (body: { name: string; description?: string }) =>
    apiRequest<{ data: Product }>('/products', { method: 'POST', body }),

  update: (id: string, body: { name?: string; description?: string }) =>
    apiRequest<{ data: Product }>(`/products/${id}`, { method: 'PATCH', body }),

  delete: (id: string) =>
    apiRequest<void>(`/products/${id}`, { method: 'DELETE' }),

  // Variants
  createVariant: (
    productId: string,
    body: { sku: string; barcode?: string; stockQuantity?: number; attributeValueIds?: string[] },
  ) =>
    apiRequest<{ data: ProductVariant }>(`/products/${productId}/variants`, {
      method: 'POST',
      body,
    }),

  updateVariant: (
    variantId: string,
    body: { sku?: string; barcode?: string; stockQuantity?: number },
  ) =>
    apiRequest<{ data: ProductVariant }>(`/products/variants/${variantId}`, {
      method: 'PATCH',
      body,
    }),

  deleteVariant: (variantId: string) =>
    apiRequest<void>(`/products/variants/${variantId}`, { method: 'DELETE' }),

  // Attributes
  attributes: () =>
    apiRequest<{ data: Attribute[] }>('/products/meta/attributes'),

  createAttributeValue: (body: { attributeId: string; value: string }) =>
    apiRequest<{ data: AttributeValue }>('/products/meta/attribute-values', {
      method: 'POST',
      body,
    }),
};

// ── Pricelists API ────────────────────────────────────────────────────────────

export const pricelistsApi = {
  list: () =>
    apiRequest<{ data: PriceList[] }>('/pricelists'),

  create: (body: {
    name: string;
    isDefault?: boolean;
    validFrom?: string | null;
    validTo?: string | null;
  }) =>
    apiRequest<{ data: PriceList }>('/pricelists', { method: 'POST', body }),

  update: (
    id: string,
    body: {
      name?: string;
      isDefault?: boolean;
      validFrom?: string | null;
      validTo?: string | null;
    },
  ) =>
    apiRequest<{ data: PriceList }>(`/pricelists/${id}`, {
      method: 'PATCH',
      body,
    }),

  delete: (id: string) =>
    apiRequest<void>(`/pricelists/${id}`, { method: 'DELETE' }),

  // Items
  createItem: (
    priceListId: string,
    body: {
      productId: string;
      variantId?: string | null;
      rentalPeriodId: string;
      pricePerUnit: number;
    },
  ) =>
    apiRequest<{ data: PriceListItem }>(`/pricelists/${priceListId}/items`, {
      method: 'POST',
      body,
    }),

  deleteItem: (itemId: string) =>
    apiRequest<void>(`/pricelists/items/${itemId}`, { method: 'DELETE' }),
};

// ── Rental Periods API ────────────────────────────────────────────────────────

export const rentalPeriodsApi = {
  list: () =>
    apiRequest<{ data: RentalPeriod[] }>('/rental-periods'),

  create: (body: { name: string; unit: LateFeeUnit; duration: number }) =>
    apiRequest<{ data: RentalPeriod }>('/rental-periods', {
      method: 'POST',
      body,
    }),

  update: (
    id: string,
    body: { name?: string; unit?: LateFeeUnit; duration?: number },
  ) =>
    apiRequest<{ data: RentalPeriod }>(`/rental-periods/${id}`, {
      method: 'PATCH',
      body,
    }),

  delete: (id: string) =>
    apiRequest<void>(`/rental-periods/${id}`, { method: 'DELETE' }),
};

// ── Late Fee Rules API ────────────────────────────────────────────────────────

export const lateFeesApi = {
  list: () =>
    apiRequest<{ data: LateFeeRule[] }>('/late-fees'),

  create: (body: {
    name: string;
    unit: LateFeeUnit;
    ratePerUnit: number;
    gracePeriod?: number;
    maxLateFee?: number | null;
  }) =>
    apiRequest<{ data: LateFeeRule }>('/late-fees', { method: 'POST', body }),

  update: (
    id: string,
    body: {
      name?: string;
      unit?: LateFeeUnit;
      ratePerUnit?: number;
      gracePeriod?: number;
      maxLateFee?: number | null;
    },
  ) =>
    apiRequest<{ data: LateFeeRule }>(`/late-fees/${id}`, {
      method: 'PATCH',
      body,
    }),

  delete: (id: string) =>
    apiRequest<void>(`/late-fees/${id}`, { method: 'DELETE' }),
};

// ── Quotation Templates API ───────────────────────────────────────────────────

export const templatesApi = {
  list: () =>
    apiRequest<{ data: QuotationTemplate[] }>('/quotation-templates'),

  create: (body: {
    name: string;
    headerContent: string;
    footerContent: string;
  }) =>
    apiRequest<{ data: QuotationTemplate }>('/quotation-templates', {
      method: 'POST',
      body,
    }),

  update: (
    id: string,
    body: { name?: string; headerContent?: string; footerContent?: string },
  ) =>
    apiRequest<{ data: QuotationTemplate }>(`/quotation-templates/${id}`, {
      method: 'PATCH',
      body,
    }),

  delete: (id: string) =>
    apiRequest<void>(`/quotation-templates/${id}`, { method: 'DELETE' }),
};

// ── Phase 5 — Quotation types ─────────────────────────────────────────────────

export type QuotationStatus = 'DRAFT' | 'SENT' | 'CONFIRMED' | 'CANCELLED';
export type QuotationDeliveryMethod = 'SHIPPING' | 'STORE_PICKUP';
export type QuotationPaymentMethod = 'cash' | 'card' | 'upi' | 'bank_transfer';

export interface PortalUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

export interface QuotationLineVariant {
  id: string;
  sku: string;
  product: { id: string; name: string };
  attributeValues?: { id: string; attributeValue: { id: string; value: string; attribute: { id: string; name: string } } }[];
}

export interface QuotationLine {
  id: string;
  quotationId: string;
  variantId: string;
  variant: QuotationLineVariant;
  rentalPeriodId: string;
  rentalPeriod: { id: string; name: string; unit: string; duration: number };
  quantity: number;
  unitPrice: number;
  startDate: string;
  endDate: string;
  lineTotal: number;
}

export interface Quotation {
  id: string;
  quotationNo: string;
  status: QuotationStatus;
  validUntil: string | null;
  createdAt: string;
  customer: PortalUser;
  createdBy: { id: string; firstName: string; lastName: string };
  template: QuotationTemplate | null;
  lines: QuotationLine[];
  rentalOrder: { id: string; orderNo: string; status: string } | null;
}

export interface QuotationSummary extends Omit<Quotation, 'lines'> {
  lines: { id: string }[]; // list view only has id for count
}

export interface VariantForLine {
  id: string;
  sku: string;
  stockQuantity: number;
  product: { id: string; name: string };
  attributeValues: { id: string; attributeValue: { id: string; value: string; attribute: { id: string; name: string } } }[];
}

export interface RentalPeriodOption {
  id: string;
  name: string;
  unit: string;
  duration: number;
}

export interface ConfirmQuotationResult {
  orderId: string;
  orderNo: string;
  invoiceNo: string;
  invoiceId: string;
  totalAmount: number;
  depositAmount: number;
}

// ── Phase 5 — Quotations API ──────────────────────────────────────────────────

export const quotationsApi = {
  list: () =>
    apiRequest<{ data: QuotationSummary[] }>('/quotations'),

  getById: (id: string) =>
    apiRequest<{ data: Quotation }>(`/quotations/${id}`),

  create: (body: { customerId: string; templateId?: string; validUntil?: string }) =>
    apiRequest<{ data: Quotation }>('/quotations', { method: 'POST', body }),

  addLine: (
    id: string,
    body: { variantId: string; rentalPeriodId: string; quantity: number; unitPrice: number; startDate: string; endDate: string },
  ) =>
    apiRequest<{ data: QuotationLine }>(`/quotations/${id}/lines`, { method: 'POST', body }),

  removeLine: (id: string, lineId: string) =>
    apiRequest<void>(`/quotations/${id}/lines/${lineId}`, { method: 'DELETE' }),

  send: (id: string) =>
    apiRequest<{ data: Quotation }>(`/quotations/${id}/send`, { method: 'PATCH' }),

  cancel: (id: string) =>
    apiRequest<{ data: Quotation }>(`/quotations/${id}/cancel`, { method: 'PATCH' }),

  confirm: (
    id: string,
    body: { paymentMethod: QuotationPaymentMethod; deliveryMethod: QuotationDeliveryMethod; simulateFail?: boolean; shippingAddress?: { line1: string; line2?: string; city: string; state: string; postalCode: string; country: string; phone: string } },
  ) =>
    apiRequest<{ data: ConfirmQuotationResult }>(`/quotations/${id}/confirm`, { method: 'POST', body }),

  // Builder UI helpers
  customers: () =>
    apiRequest<{ data: PortalUser[] }>('/quotations/customers'),

  templates: () =>
    apiRequest<{ data: QuotationTemplate[] }>('/quotations/templates'),

  variants: () =>
    apiRequest<{ data: VariantForLine[] }>('/quotations/variants'),

  rentalPeriods: () =>
    apiRequest<{ data: RentalPeriodOption[] }>('/quotations/rental-periods'),
};

// ── Phase 6 — Pickup types ───────────────────────────────────────────────────

export interface PickupChecklistItem {
  id: string;
  pickupId: string;
  description: string;
  isChecked: boolean;
}

export interface Pickup {
  id: string;
  orderId: string;
  scheduledDate: string;
  sequenceNo: number | null;
  confirmedAt: string | null;
  notificationSent: boolean;
  createdAt: string;
  checklistItems: PickupChecklistItem[];
}

export interface ScheduledPickupLine {
  id: string;
  quantity: number;
  unitPrice: number;
  startDate: string;
  endDate: string;
  lineTotal: number;
  variant: {
    id: string;
    sku: string;
    product: { id: string; name: string };
    attributeValues?: { id: string; attributeValue: { id: string; value: string; attribute: { id: string; name: string } } }[];
  };
  rentalPeriod: { id: string; name: string; unit: string; duration: number };
}

export interface ScheduledPickupOrder {
  id: string;
  orderNo: string;
  status: 'CONFIRMED' | 'INVOICED' | 'PICKED_UP' | 'RETURNED' | 'LATE_RETURNED' | 'CANCELLED';
  deliveryMethod: 'SHIPPING' | 'STORE_PICKUP';
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  createdAt: string;
  customer: PortalUser;
  handledBy: { id: string; firstName: string; lastName: string } | null;
  shippingAddress: { line1: string; city: string; state: string; postalCode: string } | null;
  lines: ScheduledPickupLine[];
  pickup: Pickup | null;
}

export interface ConfirmPickupInput {
  orderId: string;
  sequenceNo?: number;
  checklistItems: { description: string; isChecked: boolean }[];
}

export interface ConfirmPickupResult {
  order: ScheduledPickupOrder;
  pickup: Pickup;
}

export const pickupsApi = {
  list: () =>
    apiRequest<{ data: ScheduledPickupOrder[] }>('/pickups'),

  get: (orderId: string) =>
    apiRequest<{ data: ScheduledPickupOrder }>(`/pickups/${orderId}`),

  confirm: (body: ConfirmPickupInput) =>
    apiRequest<{ data: ConfirmPickupResult }>('/pickups/confirm', { method: 'POST', body }),

  updateSequence: (id: string, sequenceNo: number) =>
    apiRequest<{ data: Pickup }>(`/pickups/${id}/sequence`, { method: 'PATCH', body: { sequenceNo } }),
};

// ── Phase 7 — Return & Settle types ──────────────────────────────────────────

export type RepairStatus = 'NOT_REQUIRED' | 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

export interface DepositHistoryEntry {
  id: string;
  securityDepositId: string;
  action: 'HELD' | 'DEDUCTED' | 'REFUNDED';
  amount: number;
  note: string | null;
  createdAt: string;
}

export interface SecurityDeposit {
  id: string;
  orderId: string;
  depositType: 'FIXED' | 'PERCENTAGE';
  amountHeld: number;
  status: 'HELD' | 'REFUNDED' | 'PARTIALLY_DEDUCTED';
  deductedAmount: number;
  refundedAmount: number;
  heldAt: string;
  settledAt: string | null;
  history: DepositHistoryEntry[];
}

export interface LateFeeRule {
  id: string;
  name: string;
  unit: 'HOURLY' | 'DAILY' | 'WEEKLY' | 'MONTHLY';
  ratePerUnit: number;
  gracePeriod: number;
  maxLateFee: number | null;
  createdAt: string;
}

export interface LateFeeCharge {
  id: string;
  orderId: string;
  lateFeeRuleId: string;
  lateFeeRule: LateFeeRule;
  lateUnitsElapsed: number;
  calculatedAmount: number;
  cappedAmount: number;
  appliedAt: string;
}

export interface ReturnRecord {
  id: string;
  orderId: string;
  scheduledDate: string;
  actualReturnDate: string | null;
  isLate: boolean;
  conditionInspectionNote: string | null;
  damageReported: boolean;
  damageDescription: string | null;
  missingAccessoriesNote: string | null;
  repairStatus: RepairStatus;
  confirmedAt: string | null;
  createdAt: string;
}

export interface ReturnableOrder {
  id: string;
  orderNo: string;
  status: 'PICKED_UP' | 'RETURNED' | 'LATE_RETURNED' | 'CANCELLED';
  deliveryMethod: 'SHIPPING' | 'STORE_PICKUP';
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  createdAt: string;
  customer: PortalUser;
  handledBy: { id: string; firstName: string; lastName: string } | null;
  lines: ScheduledPickupLine[];
  securityDeposit: SecurityDeposit | null;
  invoice: { id: string; invoiceNo: string; totalAmount: number; status: string } | null;
  productReturn: ReturnRecord | null;
  lateFeeCharges: LateFeeCharge[];
}

export interface CreateReturnInput {
  orderId: string;
  actualReturnDate: string; // ISO string
  conditionInspectionNote?: string;
  damageReported: boolean;
  damageDescription?: string;
  missingAccessoriesNote?: string;
  repairStatus: RepairStatus;
}

export interface SettleDepositInput {
  lateFeeRuleId?: string;
}

export interface SettleDepositResult {
  order: ReturnableOrder;
  productReturn: ReturnRecord;
  invoice: { id: string; invoiceNo: string; totalAmount: number };
  isLate: boolean;
}

export interface ReturnWithOrder extends ReturnRecord {
  order: ReturnableOrder;
}

// ── Phase 7 — Returns API ─────────────────────────────────────────────────────

export const returnsApi = {
  list: () =>
    apiRequest<{ data: ReturnableOrder[] }>('/returns'),

  getById: (id: string) =>
    apiRequest<{ data: ReturnWithOrder }>(`/returns/${id}`),

  lateFeeRules: () =>
    apiRequest<{ data: LateFeeRule[] }>('/returns/late-fee-rules'),

  create: (body: CreateReturnInput) =>
    apiRequest<{ data: ReturnWithOrder }>('/returns', { method: 'POST', body }),

  settle: (returnId: string, body: SettleDepositInput) =>
    apiRequest<{ data: SettleDepositResult }>(`/returns/${returnId}/settle`, { method: 'POST', body }),
};

export interface AdminOrderCustomer {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

export interface AdminOrderLine {
  id: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  variant: {
    sku: string;
    product: { id: string; name: string };
  };
}

export interface AdminOrder {
  id: string;
  orderNo: string;
  status: string;
  deliveryMethod: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  createdAt: string;
  customer?: AdminOrderCustomer;
  lines?: AdminOrderLine[];
}

export const ordersApi = {
  list: () =>
    apiRequest<{ data: AdminOrder[] }>('/orders'),
};

// ── Repairs API ────────────────────────────────────────────────────────────────


export interface RepairLog {
  id: string;
  returnId: string;
  status: RepairStatus;
  note: string | null;
  createdAt: string;
  updatedBy: { firstName: string; lastName: string } | null;
}

export interface RepairableReturn {
  id: string;
  orderId: string;
  repairStatus: RepairStatus;
  damageReported: boolean;
  damageDescription: string | null;
  conditionInspectionNote: string | null;
  missingAccessoriesNote: string | null;
  actualReturnDate: string | null;
  createdAt: string;
  repairLogs: RepairLog[];
  order: {
    orderNo: string;
    customer: { firstName: string; lastName: string; email: string };
    lines: { variant: { product: { name: string } } }[];
  };
}

export interface UpdateRepairStatusInput {
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  note?: string;
}

export const repairsApi = {
  list: () =>
    apiRequest<{ data: RepairableReturn[] }>('/repairs'),

  updateStatus: (returnId: string, body: UpdateRepairStatusInput) =>
    apiRequest<{ data: RepairableReturn }>(`/repairs/${returnId}/status`, { method: 'PATCH', body }),
};

// ── Barcode Lookup ─────────────────────────────────────────────────────────────

export interface VariantLookupResult {
  id: string;
  sku: string;
  barcode: string | null;
  stockQuantity: number;
  product: { id: string; name: string };
}

export const barcodeApi = {
  lookup: (barcode: string) =>
    apiRequest<{ data: VariantLookupResult }>(`/products/lookup?barcode=${encodeURIComponent(barcode)}`),
};

// ── Bonus: Route Optimization ─────────────────────────────────────────────────

export interface RouteStop {
  position: number;
  orderId: string;
  orderNo: string;
  customer: { id: string; firstName: string; lastName: string };
  address: {
    line1: string;
    city: string;
    state: string;
    postalCode: string;
    latitude: number | null;
    longitude: number | null;
  } | null;
  firstProduct: string;
  lat: number;
  lng: number;
  distanceFromPrevKm: number;
  pickupId: string | undefined;
}

export interface SkippedStop {
  orderId: string;
  orderNo: string;
  needsManualSequencing: true;
  reason: string;
}

export interface OptimizeRouteResult {
  route: RouteStop[];
  skipped: SkippedStop[];
  totalOrders: number;
}

export const pickupsRouteApi = {
  optimizeRoute: (date?: string) =>
    apiRequest<{ data: OptimizeRouteResult }>('/pickups/optimize-route', {
      method: 'POST',
      body: date ? { date } : {},
    }),
};

// ── Bonus: Predictive Maintenance ─────────────────────────────────────────────

export interface MaintenanceSuggestion {
  variantId: string;
  sku: string;
  productName: string;
  damageRate: number;
  damageRatePct: string;
  damagedCount: number;
  totalReturns: number;
  riskLevel: 'HIGH' | 'MEDIUM';
  recommendation: string;
}

export const maintenanceApi = {
  getSuggestions: () =>
    apiRequest<{ data: MaintenanceSuggestion[] }>('/maintenance/suggestions'),
};
