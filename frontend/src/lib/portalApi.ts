/**
 * portalApi — typed API helpers for the portal booking flow (Phase 4).
 * Uses the shared apiRequest wrapper (JWT auth + auto-refresh).
 */

import { apiRequest } from './api';

// ── Domain types ───────────────────────────────────────────────────────────

export type LateFeeUnit = 'HOURLY' | 'DAILY' | 'WEEKLY' | 'MONTHLY';
export type RentalOrderStatus =
  | 'CONFIRMED' | 'INVOICED' | 'PICKED_UP'
  | 'RETURNED' | 'LATE_RETURNED' | 'CANCELLED';
export type DeliveryMethod = 'SHIPPING' | 'STORE_PICKUP';
export type PaymentType = 'RENTAL_PAYMENT' | 'SECURITY_DEPOSIT';
export type PaymentStatus = 'PENDING' | 'PAID' | 'REFUNDED' | 'PARTIALLY_REFUNDED' | 'FAILED';
export type InvoiceStatus = 'DRAFT' | 'GENERATED' | 'PAID';
export type DepositStatus = 'HELD' | 'REFUNDED' | 'PARTIALLY_DEDUCTED';

export interface AttributeValue {
  id: string;
  value: string;
  attribute: { id: string; name: string };
}

export interface VariantAttributeLink {
  id: string;
  attributeValue: AttributeValue;
}

export interface ProductVariant {
  id: string;
  sku: string;
  barcode: string | null;
  stockQuantity: number;
  attributeValues: VariantAttributeLink[];
}

export interface RentalPeriod {
  id: string;
  name: string;
  unit: LateFeeUnit;
  duration: number;
}

export interface PriceListItem {
  id: string;
  pricePerUnit: number;
  rentalPeriod: RentalPeriod;
  variant: { id: string; sku: string } | null;
  priceList?: { id: string; name: string; isDefault: boolean };
}

export interface CatalogProduct {
  id: string;
  name: string;
  description: string | null;
  variants: ProductVariant[];
  priceListItems: PriceListItem[];
}

// ── Order types ────────────────────────────────────────────────────────────

export interface OrderLine {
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
    attributeValues?: VariantAttributeLink[];
  };
  rentalPeriod: RentalPeriod;
}

export interface OrderPayment {
  type: PaymentType;
  amount: number;
  status: PaymentStatus;
}

export interface OrderSecurityDeposit {
  amountHeld: number;
  status: DepositStatus;
  history?: { id: string; action: string; amount: number; note: string | null; createdAt: string }[];
}

export interface OrderInvoice {
  id: string;
  invoiceNo: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  status: InvoiceStatus;
  issuedAt: string | null;
}

export interface ShippingAddress {
  id: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
}

export interface Order {
  id: string;
  orderNo: string;
  status: RentalOrderStatus;
  deliveryMethod: DeliveryMethod;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  createdAt: string;
  lines: OrderLine[];
  securityDeposit: OrderSecurityDeposit | null;
  invoice: OrderInvoice | null;
  payments: OrderPayment[];
  shippingAddress?: ShippingAddress | null;
}

// ── API Helpers ────────────────────────────────────────────────────────────

export const catalogApi = {
  listProducts: () =>
    apiRequest<{ data: CatalogProduct[] }>('/catalog/products'),

  getProduct: (id: string) =>
    apiRequest<{ data: CatalogProduct }>(`/catalog/products/${id}`),

  listRentalPeriods: () =>
    apiRequest<{ data: RentalPeriod[] }>('/catalog/rental-periods'),
};

export interface CreateOrderLine {
  variantId: string;
  rentalPeriodId: string;
  quantity: number;
  numberOfPeriods: number;
  startDate: string;
}

export interface CreateOrderPayload {
  lines: CreateOrderLine[];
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
  paymentMethod: string;
  simulateFail?: boolean;
}

export interface CreateOrderResult {
  orderId: string;
  orderNo: string;
  invoiceNo: string;
  invoiceId: string;
  totalAmount: number;
  depositAmount: number;
}

export const ordersApi = {
  create: (body: CreateOrderPayload) =>
    apiRequest<{ data: CreateOrderResult }>('/orders', { method: 'POST', body }),

  myOrders: () =>
    apiRequest<{ data: Order[] }>('/orders/my'),

  myOrderById: (id: string) =>
    apiRequest<{ data: Order }>(`/orders/my/${id}`),
};

// ── Phase 9 — Portal Account Management ──────────────────────────────────────

export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  profileImage: string | null;
  role: 'ADMIN' | 'PORTAL_USER';
  createdAt: string;
}

export interface Address {
  id: string;
  userId: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
  isDefault: boolean;
  createdAt: string;
}

export interface AddressInput {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
  isDefault?: boolean;
}

export interface PortalPayment {
  id: string;
  userId: string;
  orderId: string;
  type: PaymentType;
  amount: number;
  status: PaymentStatus;
  createdAt: string;
  order: { id: string; orderNo: string; status: string };
}

export const portalProfileApi = {
  getProfile: () =>
    apiRequest<{ data: UserProfile }>('/portal/me'),

  updateProfile: (body: { firstName?: string; lastName?: string; profileImage?: string | null }) =>
    apiRequest<{ data: UserProfile }>('/portal/me', { method: 'PATCH', body }),

  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    apiRequest<{ data: { message: string } }>('/portal/me/change-password', { method: 'POST', body }),

  getAddresses: () =>
    apiRequest<{ data: Address[] }>('/portal/addresses'),

  createAddress: (body: AddressInput) =>
    apiRequest<{ data: Address }>('/portal/addresses', { method: 'POST', body }),

  updateAddress: (id: string, body: Partial<AddressInput>) =>
    apiRequest<{ data: Address }>(`/portal/addresses/${id}`, { method: 'PATCH', body }),

  deleteAddress: (id: string) =>
    apiRequest<void>(`/portal/addresses/${id}`, { method: 'DELETE' }),

  setDefaultAddress: (id: string) =>
    apiRequest<{ data: Address }>(`/portal/addresses/${id}/set-default`, { method: 'POST', body: {} }),

  getPayments: () =>
    apiRequest<{ data: PortalPayment[] }>('/portal/payments'),
};

// ── Notifications ──────────────────────────────────────────────────────────

export interface PortalNotification {
  id: string;
  userId: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export const notificationsApi = {
  list: () =>
    apiRequest<{ data: { notifications: PortalNotification[]; unread: number } }>('/portal/notifications'),

  markRead: (id: string) =>
    apiRequest<{ data: { success: boolean } }>(`/portal/notifications/${id}/read`, { method: 'PATCH', body: {} }),

  markAllRead: () =>
    apiRequest<{ data: { success: boolean } }>('/portal/notifications/read-all', { method: 'PATCH', body: {} }),
};
