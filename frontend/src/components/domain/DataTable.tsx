'use client';

/**
 * DataTable — fully implemented shared component.
 *
 * Reused across ALL admin CRUD screens:
 *   Products · Pricelists · RentalPeriods · LateFeeRules · QuotationTemplates
 *
 * Features:
 *  - Generic <TData extends object> — works with any row shape
 *  - Column definitions: header · accessor · custom cell renderer · sortable flag
 *  - Client-side text search (searchKey prop)
 *  - Tri-state column sort: asc → desc → none
 *  - Loading skeleton (5-row shimmer)
 *  - Empty state with icon
 *  - Toolbar slot for action buttons (Add, Export, etc.)
 *  - Row click callback
 */

import React, { useState, useMemo } from 'react';
import {
  Search,
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  FileX,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ColumnDef<TData> {
  id: string;
  header: string;
  /** Direct key on TData; used when no custom cell renderer provided */
  accessorKey?: keyof TData;
  /** Custom cell renderer — preferred over accessorKey for rich content */
  cell?: (row: TData) => React.ReactNode;
  sortable?: boolean;
  /** Extra className applied to both <th> and <td> */
  className?: string;
}

export interface DataTableProps<TData> {
  columns: ColumnDef<TData>[];
  data: TData[];
  isLoading?: boolean;
  emptyMessage?: string;
  onRowClick?: (row: TData) => void;
  /** Key on TData used for the search filter */
  searchKey?: keyof TData;
  searchPlaceholder?: string;
  /** Slot rendered in the toolbar row (right side) — Add button, export, etc. */
  toolbar?: React.ReactNode;
  /** Optional custom key extractor; defaults to (row as any).id ?? index */
  getRowKey?: (row: TData, index: number) => React.Key;
}

type SortDir = 'asc' | 'desc' | null;

// ── Component ─────────────────────────────────────────────────────────────────

export function DataTable<TData extends object>({
  columns,
  data,
  isLoading = false,
  emptyMessage = 'No records found.',
  onRowClick,
  searchKey,
  searchPlaceholder = 'Search…',
  toolbar,
  getRowKey,
}: DataTableProps<TData>) {
  const [search, setSearch] = useState('');
  const [sortColId, setSortColId] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>(null);

  // ── Filter ────────────────────────────────────────────────────────────────

  const filtered = useMemo(() => {
    if (!searchKey || !search.trim()) return data;
    const q = search.toLowerCase();
    return data.filter((row) => {
      const val = (row as Record<string, unknown>)[searchKey as string];
      return String(val ?? '').toLowerCase().includes(q);
    });
  }, [data, search, searchKey]);

  // ── Sort ──────────────────────────────────────────────────────────────────

  const sorted = useMemo(() => {
    if (!sortColId || !sortDir) return filtered;
    const col = columns.find((c) => c.id === sortColId);
    if (!col?.accessorKey) return filtered;
    return [...filtered].sort((a, b) => {
      const aVal = (a as Record<string, unknown>)[col.accessorKey as string] ?? '';
      const bVal = (b as Record<string, unknown>)[col.accessorKey as string] ?? '';
      const cmp = String(aVal).localeCompare(String(bVal), undefined, { numeric: true });
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [filtered, sortColId, sortDir, columns]);

  function handleSort(colId: string) {
    if (sortColId !== colId) { setSortColId(colId); setSortDir('asc'); return; }
    if (sortDir === 'asc') { setSortDir('desc'); return; }
    setSortColId(null);
    setSortDir(null);
  }

  function defaultKey(row: TData, index: number): React.Key {
    return (row as Record<string, unknown>)['id'] as React.Key ?? index;
  }

  const keyFn = getRowKey ?? defaultKey;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-3">
      {/* Toolbar row */}
      {(searchKey || toolbar) && (
        <div className="flex items-center justify-between gap-3 flex-wrap">
          {searchKey ? (
            <div className="relative max-w-xs w-full min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
              <Input
                id="datatable-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={searchPlaceholder}
                className="pl-9"
              />
            </div>
          ) : (
            <div />
          )}
          {toolbar && <div className="shrink-0">{toolbar}</div>}
        </div>
      )}

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((col) => (
              <TableHead
                key={col.id}
                className={cn(
                  col.className,
                  col.sortable && 'cursor-pointer select-none hover:bg-ink/80 transition-colors',
                )}
                onClick={col.sortable ? () => handleSort(col.id) : undefined}
              >
                <span className="inline-flex items-center gap-1.5">
                  {col.header}
                  {col.sortable && (
                    sortColId === col.id ? (
                      sortDir === 'asc'
                        ? <ChevronUp className="w-3 h-3 shrink-0" />
                        : <ChevronDown className="w-3 h-3 shrink-0" />
                    ) : (
                      <ChevronsUpDown className="w-3 h-3 shrink-0 opacity-40" />
                    )
                  )}
                </span>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>

        <TableBody>
          {/* Loading skeleton */}
          {isLoading && (
            Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i}>
                {columns.map((col) => (
                  <TableCell key={col.id} className={col.className}>
                    <div className="h-4 bg-muted animate-pulse rounded w-full max-w-[180px]" />
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}

          {/* Empty state */}
          {!isLoading && sorted.length === 0 && (
            <TableRow>
              <TableCell colSpan={columns.length} className="p-6 text-center">
                <EmptyState
                  title="No Records Found"
                  description={
                    search
                      ? `No matching records found for "${search}". Try adjusting your filter.`
                      : emptyMessage
                  }
                  action={
                    search
                      ? {
                          label: "Clear Search",
                          onClick: () => setSearch(""),
                        }
                      : undefined
                  }
                />
              </TableCell>
            </TableRow>
          )}

          {/* Data rows */}
          {!isLoading &&
            sorted.map((row, i) => (
              <TableRow
                key={keyFn(row, i)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(onRowClick && 'cursor-pointer')}
              >
                {columns.map((col) => (
                  <TableCell key={col.id} className={col.className}>
                    {col.cell
                      ? col.cell(row)
                      : String(
                          (row as Record<string, unknown>)[col.accessorKey as string] ?? '—',
                        )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
        </TableBody>
      </Table>

      {/* Record count */}
      {!isLoading && sorted.length > 0 && (
        <p className="text-xs text-muted-foreground font-mono tabular-nums">
          {sorted.length} {sorted.length === 1 ? 'record' : 'records'}
          {search && ` matching "${search}"`}
        </p>
      )}
    </div>
  );
}
