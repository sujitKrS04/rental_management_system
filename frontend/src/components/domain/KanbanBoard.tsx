/**
 * KanbanBoard — Phase 1 build target.
 *
 * Composed component for visualising Lease records by status columns.
 * Columns: DRAFT | ACTIVE | EXPIRED | TERMINATED
 *
 * Features (Phase 1):
 *  - Drag-and-drop cards between columns (react-dnd or @dnd-kit)
 *  - Optimistic status updates via API
 *  - Column header with count badge
 *  - Card shows: tenant name, unit, rent amount, dates
 *
 * @example
 * <KanbanBoard leases={leases} onStatusChange={handleStatusChange} />
 */

import React from "react";
import type { Lease } from "@/types";

export interface KanbanBoardProps {
  leases: Lease[];
  onStatusChange?: (leaseId: string, newStatus: Lease["status"]) => void;
  isLoading?: boolean;
}

// TODO (Phase 1): Implement KanbanBoard with drag-and-drop
export function KanbanBoard(_props: KanbanBoardProps): React.ReactElement {
  return (
    <div className="text-muted-foreground text-sm p-4 surface">
      KanbanBoard — Phase 1 build target
    </div>
  );
}
