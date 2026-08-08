import React from "react";
import { Badge, type BadgeProps } from "@/components/ui/badge";

/**
 * StatusBadge — UI/Motion Polish Pass.
 *
 * Composed component mapping all domain status enums to the correct Badge variant.
 * Smooth 300ms transition morphing when status changes in real-time.
 */

export type DomainStatus =
  // RentalOrder
  | "CONFIRMED"
  | "INVOICED"
  | "PICKED_UP"
  | "RETURNED"
  | "LATE_RETURNED"
  | "CANCELLED"
  // Quotation
  | "DRAFT"
  | "SENT"
  // Payment & Invoice
  | "PENDING"
  | "PAID"
  | "COMPLETED"
  | "FAILED"
  | "REFUNDED"
  | "PARTIALLY_REFUNDED"
  | "UNPAID"
  | "OVERDUE"
  // Lease & Unit
  | "ACTIVE"
  | "EXPIRED"
  | "TERMINATED"
  | "OCCUPIED"
  | "VACANT"
  | "MAINTENANCE"
  | "RESERVED"
  | string;

const STATUS_MAP: Record<string, { variant: BadgeProps["variant"]; label: string }> = {
  // Rental Order
  CONFIRMED:     { variant: "active",      label: "Confirmed" },
  INVOICED:      { variant: "info",        label: "Invoiced" },
  PICKED_UP:     { variant: "warning",     label: "Picked Up" },
  RETURNED:      { variant: "active",      label: "Returned" },
  LATE_RETURNED: { variant: "destructive", label: "Late Return" },
  CANCELLED:     { variant: "muted",       label: "Cancelled" },

  // Quotation
  DRAFT:         { variant: "muted",       label: "Draft" },
  SENT:          { variant: "warning",     label: "Sent" },

  // Payments & Invoices
  PENDING:       { variant: "warning",     label: "Pending" },
  PAID:          { variant: "active",      label: "Paid" },
  COMPLETED:     { variant: "active",      label: "Completed" },
  FAILED:        { variant: "destructive", label: "Failed" },
  REFUNDED:      { variant: "muted",       label: "Refunded" },
  PARTIALLY_REFUNDED: { variant: "warning", label: "Partially Refunded" },
  UNPAID:        { variant: "destructive", label: "Unpaid" },
  OVERDUE:       { variant: "destructive", label: "Overdue" },

  // Lease & Units
  ACTIVE:        { variant: "active",      label: "Active" },
  EXPIRED:       { variant: "muted",       label: "Expired" },
  TERMINATED:    { variant: "destructive", label: "Terminated" },
  OCCUPIED:      { variant: "active",      label: "Occupied" },
  VACANT:        { variant: "warning",     label: "Vacant" },
  MAINTENANCE:   { variant: "muted",       label: "Maintenance" },
  RESERVED:      { variant: "warning",     label: "Reserved" },
};

export interface StatusBadgeProps {
  status: DomainStatus;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const formattedDefaultLabel =
    status
      ? status
          .toLowerCase()
          .split("_")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ")
      : "Unknown";

  const config = STATUS_MAP[status] ?? {
    variant: "muted" as const,
    label: formattedDefaultLabel,
  };

  return (
    <Badge variant={config.variant} className={className}>
      {config.label}
    </Badge>
  );
}

