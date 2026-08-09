'use client';

/**
 * Rental Periods Admin Page
 *
 * DataTable + FormField + Modal — same three shared components.
 */

import React, { useState } from 'react';
import { Plus, Pencil, Trash2, CalendarDays } from 'lucide-react';
import { DataTable, type ColumnDef } from '@/components/domain/DataTable';
import { FormField } from '@/components/domain/FormField';
import { Modal } from '@/components/domain/Modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useApi } from '@/hooks/useApi';
import { rentalPeriodsApi, type RentalPeriod, type LateFeeUnit } from '@/lib/adminApi';

const UNIT_OPTIONS: { value: LateFeeUnit; label: string }[] = [
  { value: 'HOURLY', label: 'Hourly' },
  { value: 'DAILY', label: 'Daily' },
  { value: 'WEEKLY', label: 'Weekly' },
  { value: 'MONTHLY', label: 'Monthly' },
];

const UNIT_VARIANT: Record<LateFeeUnit, 'default' | 'active' | 'warning' | 'muted'> = {
  HOURLY: 'warning',
  DAILY: 'active',
  WEEKLY: 'default',
  MONTHLY: 'muted',
};

function buildColumns(
  onEdit: (rp: RentalPeriod) => void,
  onDelete: (rp: RentalPeriod) => void,
): ColumnDef<RentalPeriod>[] {
  return [
    {
      id: 'name',
      header: 'Period Name',
      accessorKey: 'name',
      sortable: true,
      cell: (row) => <span className="font-medium">{row.name}</span>,
    },
    {
      id: 'unit',
      header: 'Unit',
      accessorKey: 'unit',
      sortable: true,
      cell: (row) => (
        <Badge variant={UNIT_VARIANT[row.unit]}>
          {row.unit}
        </Badge>
      ),
      className: 'w-28',
    },
    {
      id: 'duration',
      header: 'Duration',
      accessorKey: 'duration',
      sortable: true,
      cell: (row) => (
        <span className="tabular-nums font-mono text-sm">
          {row.duration} {row.unit.toLowerCase()}{row.duration !== 1 ? 's' : ''}
        </span>
      ),
      className: 'w-36',
    },
    {
      id: 'actions',
      header: '',
      className: 'w-24',
      cell: (row) => (
        <div className="flex items-center gap-1.5 justify-end">
          <Button
            id={`edit-rp-${row.id}`}
            size="icon-sm"
            variant="ghost"
            onClick={(e) => { e.stopPropagation(); onEdit(row); }}
          >
            <Pencil />
          </Button>
          <Button
            id={`delete-rp-${row.id}`}
            size="icon-sm"
            variant="ghost"
            className="text-crimson hover:text-crimson hover:bg-crimson/10"
            onClick={(e) => { e.stopPropagation(); onDelete(row); }}
          >
            <Trash2 />
          </Button>
        </div>
      ),
    },
  ];
}

// ── Form state type ───────────────────────────────────────────────────────────

interface RPForm {
  name: string;
  unit: LateFeeUnit;
  duration: string;
}

const DEFAULT_FORM: RPForm = { name: '', unit: 'DAILY', duration: '1' };

export default function RentalPeriodsPage() {
  const { data, loading, refresh } = useApi(
    () => rentalPeriodsApi.list().then((r) => r.data),
  );

  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<RentalPeriod | null>(null);
  const [form, setForm] = useState<RPForm>(DEFAULT_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<RentalPeriod | null>(null);
  const [deleting, setDeleting] = useState(false);

  function openCreate() {
    setEditTarget(null);
    setForm(DEFAULT_FORM);
    setFormError('');
    setFormOpen(true);
  }

  function openEdit(rp: RentalPeriod) {
    setEditTarget(rp);
    setForm({ name: rp.name, unit: rp.unit, duration: String(rp.duration) });
    setFormError('');
    setFormOpen(true);
  }

  async function handleSave() {
    if (!form.name.trim()) { setFormError('Name is required.'); return; }
    const duration = parseInt(form.duration, 10);
    if (!duration || duration < 1) { setFormError('Duration must be ≥ 1.'); return; }
    setSaving(true);
    try {
      if (editTarget) {
        await rentalPeriodsApi.update(editTarget.id, { name: form.name, unit: form.unit, duration });
      } else {
        await rentalPeriodsApi.create({ name: form.name, unit: form.unit, duration });
      }
      setFormOpen(false);
      refresh();
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await rentalPeriodsApi.delete(deleteTarget.id);
      setDeleteTarget(null);
      refresh();
    } finally {
      setDeleting(false);
    }
  }

  const columns = buildColumns(openEdit, setDeleteTarget);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight flex items-center gap-2">
          <CalendarDays className="w-6 h-6 text-emerald" />
          Rental Periods
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Define the time units and durations used across pricelists and orders.
        </p>
      </div>

      <div className="surface p-4">
        <DataTable<RentalPeriod>
          columns={columns}
          data={data ?? []}
          isLoading={loading}
          searchKey="name"
          searchPlaceholder="Search periods…"
          emptyMessage="No rental periods defined yet."
          toolbar={
            <Button id="add-period-btn" onClick={openCreate}>
              <Plus />
              Add Period
            </Button>
          }
        />
      </div>

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editTarget ? `Edit "${editTarget.name}"` : 'New Rental Period'}
        confirmLabel={editTarget ? 'Update' : 'Create Period'}
        onConfirm={handleSave}
        isConfirming={saving}
        size="sm"
      >
        <div className="space-y-4 py-2">
          {formError && (
            <p className="text-xs text-destructive font-medium">{formError}</p>
          )}
          <FormField label="Period Name" htmlFor="rp-name" required>
            <Input
              id="rp-name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. 1 Day, Weekly, Monthly"
              autoFocus
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Unit" htmlFor="rp-unit" required>
              <Select
                id="rp-unit"
                value={form.unit}
                onChange={(e) =>
                  setForm((f) => ({ ...f, unit: e.target.value as LateFeeUnit }))
                }
              >
                {UNIT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </Select>
            </FormField>
            <FormField label="Duration" htmlFor="rp-duration" required hint="Number of units">
              <Input
                id="rp-duration"
                type="number"
                min={1}
                className="font-mono"
                value={form.duration}
                onChange={(e) => setForm((f) => ({ ...f, duration: e.target.value }))}
              />
            </FormField>
          </div>
        </div>
      </Modal>

      {/* Delete Modal */}
      <Modal
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Rental Period?"
        description={`"${deleteTarget?.name}" will be removed. Pricelists referencing it may be affected.`}
        confirmLabel="Delete"
        confirmVariant="destructive"
        onConfirm={handleDelete}
        isConfirming={deleting}
        size="sm"
      />
    </div>
  );
}
