'use client';

/**
 * Late Fee Rules Admin Page
 *
 * DataTable + FormField + Modal — same three shared components.
 */

import React, { useState } from 'react';
import { Plus, Pencil, Trash2, Clock } from 'lucide-react';
import { DataTable, type ColumnDef } from '@/components/domain/DataTable';
import { FormField } from '@/components/domain/FormField';
import { Modal } from '@/components/domain/Modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useApi } from '@/hooks/useApi';
import { lateFeesApi, type LateFeeRule, type LateFeeUnit } from '@/lib/adminApi';

const UNIT_OPTIONS: { value: LateFeeUnit; label: string }[] = [
  { value: 'HOURLY', label: 'Hourly' },
  { value: 'DAILY', label: 'Daily' },
  { value: 'WEEKLY', label: 'Weekly' },
  { value: 'MONTHLY', label: 'Monthly' },
];

function fmtCurrency(n: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(n);
}

function buildColumns(
  onEdit: (rule: LateFeeRule) => void,
  onDelete: (rule: LateFeeRule) => void,
): ColumnDef<LateFeeRule>[] {
  return [
    {
      id: 'name',
      header: 'Rule Name',
      accessorKey: 'name',
      sortable: true,
      cell: (row) => <span className="font-medium">{row.name}</span>,
    },
    {
      id: 'unit',
      header: 'Charged Per',
      cell: (row) => <Badge variant="outline">{row.unit}</Badge>,
      className: 'w-28',
    },
    {
      id: 'ratePerUnit',
      header: 'Rate / Unit',
      accessorKey: 'ratePerUnit',
      sortable: true,
      cell: (row) => (
        <span className="tabular-nums font-medium">{fmtCurrency(row.ratePerUnit)}</span>
      ),
      className: 'w-32',
    },
    {
      id: 'gracePeriod',
      header: 'Grace Period',
      accessorKey: 'gracePeriod',
      sortable: true,
      cell: (row) => (
        <span className="tabular-nums text-muted-foreground">
          {row.gracePeriod} {row.gracePeriod === 1 ? 'hr' : 'hrs'}
        </span>
      ),
      className: 'w-32',
    },
    {
      id: 'maxLateFee',
      header: 'Cap',
      cell: (row) => (
        <span className="tabular-nums text-muted-foreground">
          {row.maxLateFee != null ? fmtCurrency(row.maxLateFee) : <em className="opacity-40">No cap</em>}
        </span>
      ),
      className: 'w-32',
    },
    {
      id: 'actions',
      header: '',
      className: 'w-24',
      cell: (row) => (
        <div className="flex items-center gap-1.5 justify-end">
          <Button
            id={`edit-fee-${row.id}`}
            size="icon-sm"
            variant="ghost"
            onClick={(e) => { e.stopPropagation(); onEdit(row); }}
          >
            <Pencil />
          </Button>
          <Button
            id={`delete-fee-${row.id}`}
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

interface FeeForm {
  name: string;
  unit: LateFeeUnit;
  ratePerUnit: string;
  gracePeriod: string;
  maxLateFee: string;
}

const DEFAULT_FORM: FeeForm = {
  name: '', unit: 'DAILY', ratePerUnit: '', gracePeriod: '0', maxLateFee: '',
};

export default function LateFeesPage() {
  const { data, loading, refresh } = useApi(
    () => lateFeesApi.list().then((r) => r.data),
  );

  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<LateFeeRule | null>(null);
  const [form, setForm] = useState<FeeForm>(DEFAULT_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<LateFeeRule | null>(null);
  const [deleting, setDeleting] = useState(false);

  function openCreate() {
    setEditTarget(null);
    setForm(DEFAULT_FORM);
    setFormError('');
    setFormOpen(true);
  }

  function openEdit(rule: LateFeeRule) {
    setEditTarget(rule);
    setForm({
      name: rule.name,
      unit: rule.unit,
      ratePerUnit: String(rule.ratePerUnit),
      gracePeriod: String(rule.gracePeriod),
      maxLateFee: rule.maxLateFee != null ? String(rule.maxLateFee) : '',
    });
    setFormError('');
    setFormOpen(true);
  }

  async function handleSave() {
    if (!form.name.trim()) { setFormError('Name is required.'); return; }
    if (!form.ratePerUnit || parseFloat(form.ratePerUnit) < 0) {
      setFormError('Rate per unit must be ≥ 0.');
      return;
    }
    setSaving(true);
    try {
      const body = {
        name: form.name,
        unit: form.unit,
        ratePerUnit: parseFloat(form.ratePerUnit),
        gracePeriod: parseInt(form.gracePeriod, 10) || 0,
        maxLateFee: form.maxLateFee !== '' ? parseFloat(form.maxLateFee) : null,
      };
      if (editTarget) {
        await lateFeesApi.update(editTarget.id, body);
      } else {
        await lateFeesApi.create(body);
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
      await lateFeesApi.delete(deleteTarget.id);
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
          <Clock className="w-6 h-6 text-emerald" />
          Late Fee Rules
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Configure how late returns are charged — rate, grace period, and optional cap.
        </p>
      </div>

      <div className="surface p-4">
        <DataTable<LateFeeRule>
          columns={columns}
          data={data ?? []}
          isLoading={loading}
          searchKey="name"
          searchPlaceholder="Search rules…"
          emptyMessage="No late fee rules configured."
          toolbar={
            <Button id="add-fee-btn" onClick={openCreate}>
              <Plus />
              Add Rule
            </Button>
          }
        />
      </div>

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editTarget ? `Edit "${editTarget.name}"` : 'New Late Fee Rule'}
        confirmLabel={editTarget ? 'Update' : 'Create Rule'}
        onConfirm={handleSave}
        isConfirming={saving}
        size="md"
      >
        <div className="space-y-4 py-2">
          {formError && (
            <p className="text-xs text-destructive font-medium">{formError}</p>
          )}
          <FormField label="Rule Name" htmlFor="fee-name" required>
            <Input
              id="fee-name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Standard Daily Late Fee"
              autoFocus
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Charged Per" htmlFor="fee-unit" required>
              <Select
                id="fee-unit"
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
            <FormField
              label="Rate per Unit (₹)"
              htmlFor="fee-rate"
              required
            >
              <Input
                id="fee-rate"
                type="number"
                min={0}
                step="0.01"
                className="font-mono"
                value={form.ratePerUnit}
                onChange={(e) => setForm((f) => ({ ...f, ratePerUnit: e.target.value }))}
                placeholder="0.00"
              />
            </FormField>
            <FormField
              label="Grace Period (hours)"
              htmlFor="fee-grace"
              hint="Free time before late fees begin"
            >
              <Input
                id="fee-grace"
                type="number"
                min={0}
                className="font-mono"
                value={form.gracePeriod}
                onChange={(e) => setForm((f) => ({ ...f, gracePeriod: e.target.value }))}
              />
            </FormField>
            <FormField
              label="Max Late Fee (₹)"
              htmlFor="fee-cap"
              hint="Leave blank for no cap"
            >
              <Input
                id="fee-cap"
                type="number"
                min={0}
                step="0.01"
                className="font-mono"
                value={form.maxLateFee}
                onChange={(e) => setForm((f) => ({ ...f, maxLateFee: e.target.value }))}
                placeholder="Optional cap"
              />
            </FormField>
          </div>
        </div>
      </Modal>

      {/* Delete Modal */}
      <Modal
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Late Fee Rule?"
        description={`"${deleteTarget?.name}" will be removed permanently.`}
        confirmLabel="Delete Rule"
        confirmVariant="destructive"
        onConfirm={handleDelete}
        isConfirming={deleting}
        size="sm"
      />
    </div>
  );
}
