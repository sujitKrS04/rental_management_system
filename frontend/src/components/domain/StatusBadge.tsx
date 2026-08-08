import React from "react";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import type { LeaseStatus, UnitStatus, PaymentStatus } from "@/types";

/**
 * StatusBadge — Phase 1 build target.
 *
 * Composed component mapping domain status enums to the correct Badge variant.
 * All statuses from all entities (lease, unit, payment) are handled here
 * to keep theming decisions in one place.
 *
 * @example
 * <StatusBadge status="ACTIVE" />           // → teal "Active"
 * <StatusBadge status="TERMINATED" />        // → rust "Terminated"
 * <StatusBadge status="PENDING" />           // → amber "Pending"
 */

type DomainStatus = LeaseStatus | UnitStatus | PaymentStatus;

const STATUS_MAP: Record<DomainStatus, { variant: BadgeProps["variant"]; label: string }> = {
  // Lease statuses
  ACTIVE:      { variant: "active",      label: "Active" },
  DRAFT:       { variant: "warning",     label: "Draft" },
  EXPIRED:     { variant: "muted",       label: "Expired" },
  TERMINATED:  { variant: "destructive", label: "Terminated" },
  // Unit statuses
  OCCUPIED:    { variant: "active",      label: "Occupied" },
  VACANT:      { variant: "warning",     label: "Vacant" },
  MAINTENANCE: { variant: "muted",       label: "Maintenance" },
  RESERVED:    { variant: "warning",     label: "Reserved" },
  // Payment statuses
  COMPLETED:   { variant: "active",      label: "Paid" },
  PENDING:     { variant: "warning",     label: "Pending" },
  FAILED:      { variant: "destructive", label: "Failed" },
  REFUNDED:    { variant: "muted",       label: "Refunded" },
};

export interface StatusBadgeProps {
  status: DomainStatus;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = STATUS_MAP[status] ?? { variant: "muted" as const, label: status };
  return (
    <Badge variant={config.variant} className={className}>
      {config.label}
    </Badge>
  );
}
