'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, RefreshCw, ClipboardList, LayoutList, Kanban } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DataTable, type ColumnDef } from '@/components/domain/DataTable';
import { KanbanBoard } from '@/components/domain/KanbanBoard';
import { useApi } from '@/hooks/useApi';
import { quotationsApi, type QuotationSummary, type QuotationStatus } from '@/lib/adminApi';

// ── Status config ─────────────────────────────────────────────────────────────

const STATUS_TABS: { key: QuotationStatus | 'ALL'; label: string }[] = [
  { key: 'ALL',       label: 'All' },
  { key: 'DRAFT',     label: 'Draft' },
  { key: 'SENT',      label: 'Sent' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

const STATUS_VARIANT: Record<QuotationStatus, 'muted' | 'warning' | 'active' | 'destructive'> = {
  DRAFT:     'muted',
  SENT:      'warning',
  CONFIRMED: 'active',
  CANCELLED: 'destructive',
};

function fmtDate(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

interface QuotationRow {
  id: string;
  quotationNo: string;
  customer: string;
  status: QuotationStatus;
  linesCount: number;
  validUntil: string | null;
  createdAt: string;
}

const COLUMNS: ColumnDef<QuotationRow>[] = [
  {
    id: 'quotationNo',
    header: 'Quotation #',
    accessorKey: 'quotationNo',
    sortable: true,
    className: 'font-mono text-xs',
  },
  {
    id: 'customer',
    header: 'Customer',
    accessorKey: 'customer',
    sortable: true,
  },
  {
    id: 'status',
    header: 'Status',
    sortable: true,
    cell: (row) => (
      <Badge variant={STATUS_VARIANT[row.status]} className="text-[10px]">
        {row.status}
      </Badge>
    ),
  },
  {
    id: 'linesCount',
    header: 'Lines',
    accessorKey: 'linesCount',
    className: 'text-center',
  },
  {
    id: 'validUntil',
    header: 'Valid Until',
    cell: (row) => fmtDate(row.validUntil),
  },
  {
    id: 'createdAt',
    header: 'Created',
    sortable: true,
    cell: (row) => fmtDate(row.createdAt),
  },
];

// ── Page ──────────────────────────────────────────────────────────────────────

export default function QuotationsPage() {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');
  const { data: quotations, loading, error, refresh } = useApi(
    () => quotationsApi.list().then((r) => r.data),
  );
  const [activeTab, setActiveTab] = useState<QuotationStatus | 'ALL'>('ALL');

  const filtered = useMemo(() => {
    if (!quotations) return [];
    if (activeTab === 'ALL') return quotations;
    return quotations.filter((q) => q.status === activeTab);
  }, [quotations, activeTab]);

  const rows: QuotationRow[] = useMemo(() => {
    return filtered.map((q: QuotationSummary) => ({
      id: q.id,
      quotationNo: q.quotationNo,
      customer: `${q.customer.firstName} ${q.customer.lastName}`,
      status: q.status,
      linesCount: q.lines.length,
      validUntil: q.validUntil,
      createdAt: q.createdAt,
    }));
  }, [filtered]);

  // Kanban columns — one per QuotationStatus
  const kanbanColumns = useMemo(() => {
    const all = quotations ?? [];
    return [
      { key: 'DRAFT',     label: 'Draft',     accent: 'default' as const, items: all.filter((q) => q.status === 'DRAFT') },
      { key: 'SENT',      label: 'Sent',      accent: 'violet'   as const, items: all.filter((q) => q.status === 'SENT') },
      { key: 'CONFIRMED', label: 'Confirmed', accent: 'emerald'    as const, items: all.filter((q) => q.status === 'CONFIRMED') },
      { key: 'CANCELLED', label: 'Cancelled', accent: 'crimson'    as const, items: all.filter((q) => q.status === 'CANCELLED') },
    ];
  }, [quotations]);

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-emerald" />
            Quotations
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage offline quotations and convert them to rental orders.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* List / Kanban toggle */}
          <div className="flex border border-border">
            <button
              id="view-list-btn"
              onClick={() => setViewMode('list')}
              className={`px-2.5 py-1.5 text-xs flex items-center gap-1.5 transition-colors ${
                viewMode === 'list' ? 'bg-ink text-paper' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" /> List
            </button>
            <button
              id="view-kanban-btn"
              onClick={() => setViewMode('kanban')}
              className={`px-2.5 py-1.5 text-xs flex items-center gap-1.5 transition-colors ${
                viewMode === 'kanban' ? 'bg-ink text-paper' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" /> Kanban
            </button>
          </div>
          <Button id="refresh-quotations" variant="outline" size="sm" onClick={refresh}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button id="new-quotation-btn" onClick={() => router.push('/quotations/new')}>
            <Plus className="w-4 h-4" />
            New Quotation
          </Button>
        </div>
      </div>

      {/* Status tabs */}
      <div className="flex items-center gap-1 border-b border-border pb-0 overflow-x-auto">
        {STATUS_TABS.map((tab) => {
          const count = tab.key === 'ALL'
            ? (quotations?.length ?? 0)
            : (quotations?.filter((q) => q.status === tab.key).length ?? 0);
          return (
            <button
              key={tab.key}
              id={`tab-${tab.key.toLowerCase()}`}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap
                ${activeTab === tab.key
                  ? 'border-ink text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
            >
              {tab.label}
              <span className={`ml-1.5 font-mono text-[10px] ${activeTab === tab.key ? 'text-foreground' : 'text-muted-foreground/60'}`}>
                ({count})
              </span>
            </button>
          );
        })}
      </div>

      {/* Error */}
      {error && (
        <div className="surface p-4 text-sm text-crimson border-crimson/20 bg-crimson/5">{error}</div>
      )}

      {viewMode === 'kanban' ? (
        <KanbanBoard
          columns={kanbanColumns}
          isLoading={loading}
          renderCard={(q) => (
            <div
              className="p-3 cursor-pointer hover:bg-ink/5 transition-colors"
              onClick={() => router.push(`/quotations/${q.id}`)}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <span className="font-mono text-xs font-semibold">{q.quotationNo}</span>
                <Badge variant={STATUS_VARIANT[q.status]} className="text-[10px] shrink-0">
                  {q.status}
                </Badge>
              </div>
              <p className="text-sm font-medium truncate">
                {q.customer.firstName} {q.customer.lastName}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {q.lines.length} line{q.lines.length !== 1 ? 's' : ''}
                {q.validUntil ? ` · valid until ${fmtDate(q.validUntil)}` : ''}
              </p>
            </div>
          )}
        />
      ) : (
        <>
          {/* Status tabs */}
          <div className="flex items-center gap-1 border-b border-border pb-0 overflow-x-auto">
            {STATUS_TABS.map((tab) => {
              const count = tab.key === 'ALL'
                ? (quotations?.length ?? 0)
                : (quotations?.filter((q) => q.status === tab.key).length ?? 0);
              return (
                <button
                  key={tab.key}
                  id={`tab-${tab.key.toLowerCase()}`}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-4 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap
                    ${activeTab === tab.key
                      ? 'border-ink text-foreground'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                >
                  {tab.label}
                  <span className={`ml-1.5 font-mono text-[10px] ${activeTab === tab.key ? 'text-foreground' : 'text-muted-foreground/60'}`}>
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>

          <DataTable
            columns={COLUMNS}
            data={rows}
            isLoading={loading}
            searchKey="quotationNo"
            searchPlaceholder="Search by quotation #..."
            emptyMessage={
              activeTab === 'ALL'
                ? 'No quotations yet. Create one to get started.'
                : `No ${activeTab.toLowerCase()} quotations.`
            }
            onRowClick={(row) => router.push(`/quotations/${row.id}`)}
          />
        </>
      )}
    </div>
  );
}
