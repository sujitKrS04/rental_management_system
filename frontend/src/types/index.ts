// ── Domain entity types (mirrors Prisma models) ──────────────────────────

export type UserRole = "ADMIN" | "MANAGER" | "TENANT";

export interface User {
  id: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export type PropertyType =
  | "APARTMENT_COMPLEX"
  | "SINGLE_FAMILY"
  | "COMMERCIAL"
  | "MIXED_USE";

export interface Property {
  id: string;
  name: string;
  type: PropertyType;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  _count?: { units: number };
}

export type UnitStatus = "VACANT" | "OCCUPIED" | "MAINTENANCE" | "RESERVED";

export interface Unit {
  id: string;
  propertyId: string;
  unitNumber: string;
  floor?: number;
  bedrooms: number;
  bathrooms: number;
  areaSqft?: number;
  rentAmount: number;
  status: UnitStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Tenant {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  phone?: string;
  createdAt: string;
  updatedAt: string;
}

export type LeaseStatus = "DRAFT" | "ACTIVE" | "EXPIRED" | "TERMINATED";

export interface Lease {
  id: string;
  unitId: string;
  tenantId: string;
  status: LeaseStatus;
  startDate: string;
  endDate: string;
  rentAmount: number;
  depositAmount: number;
  signedAt?: string;
  terminatedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type PaymentStatus = "PENDING" | "COMPLETED" | "FAILED" | "REFUNDED";
export type PaymentMethod =
  | "BANK_TRANSFER"
  | "CARD"
  | "CASH"
  | "CHECK"
  | "OTHER";

export interface Payment {
  id: string;
  leaseId: string;
  amount: number;
  dueDate: string;
  paidAt?: string;
  status: PaymentStatus;
  method?: PaymentMethod;
  referenceNumber?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ── API response wrappers ─────────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}
