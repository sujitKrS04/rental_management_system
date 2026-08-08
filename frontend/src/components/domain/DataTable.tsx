/**
 * DataTable — Phase 1 build target.
 *
 * Composed component wrapping the <Table> primitive with:
 *  - Column definitions (header + accessor + cell renderer)
 *  - Sortable column headers
 *  - Client-side or server-side pagination
 *  - Search/filter input
 *  - Row selection checkboxes
 *  - Empty state
 *  - Loading skeleton
 *
 * Uses:
 *  - @/components/ui/table
 *  - @/components/ui/input (search)
 *  - @/components/ui/button (pagination)
 *
 * @example
 * <DataTable columns={propertyColumns} data={properties} />
 */

export interface ColumnDef<TData> {
  id: string;
  header: string;
  accessorKey?: keyof TData;
  cell?: (row: TData) => React.ReactNode;
  sortable?: boolean;
  className?: string;
}

export interface DataTableProps<TData> {
  columns: ColumnDef<TData>[];
  data: TData[];
  isLoading?: boolean;
  emptyMessage?: string;
  onRowClick?: (row: TData) => void;
}

// TODO (Phase 1): Implement DataTable
import React from "react";
export function DataTable<TData>(_props: DataTableProps<TData>): React.ReactElement {
  return (
    <div className="text-muted-foreground text-sm p-4 surface">
      DataTable — Phase 1 build target
    </div>
  );
}
