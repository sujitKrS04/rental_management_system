'use client';

/**
 * Quotation Templates Admin Page
 *
 * DataTable + FormField + Modal — same three shared components.
 * Uses <Textarea> for header/footer content fields.
 */

import React, { useState } from 'react';
import { Plus, Pencil, Trash2, FileText } from 'lucide-react';
import { DataTable, type ColumnDef } from '@/components/domain/DataTable';
import { FormField } from '@/components/domain/FormField';
import { Modal } from '@/components/domain/Modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useApi } from '@/hooks/useApi';
import { templatesApi, type QuotationTemplate } from '@/lib/adminApi';

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

function buildColumns(
  onEdit: (t: QuotationTemplate) => void,
  onDelete: (t: QuotationTemplate) => void,
): ColumnDef<QuotationTemplate>[] {
  return [
    {
      id: 'name',
      header: 'Template Name',
      accessorKey: 'name',
      sortable: true,
      cell: (row) => <span className="font-medium">{row.name}</span>,
    },
    {
      id: 'header',
      header: 'Header Preview',
      cell: (row) => (
        <span className="text-muted-foreground text-xs line-clamp-2 max-w-xs">
          {row.headerContent}
        </span>
      ),
    },
    {
      id: 'footer',
      header: 'Footer Preview',
      cell: (row) => (
        <span className="text-muted-foreground text-xs line-clamp-2 max-w-xs">
          {row.footerContent}
        </span>
      ),
    },
    {
      id: 'createdAt',
      header: 'Created',
      accessorKey: 'createdAt',
      sortable: true,
      cell: (row) => (
        <span className="tabular-nums text-muted-foreground text-xs">
          {fmtDate(row.createdAt)}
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
            id={`edit-tpl-${row.id}`}
            size="icon-sm"
            variant="ghost"
            onClick={(e) => { e.stopPropagation(); onEdit(row); }}
          >
            <Pencil />
          </Button>
          <Button
            id={`delete-tpl-${row.id}`}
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

interface TplForm {
  name: string;
  headerContent: string;
  footerContent: string;
}

const DEFAULT_FORM: TplForm = { name: '', headerContent: '', footerContent: '' };

export default function QuotationTemplatesPage() {
  const { data, loading, refresh } = useApi(
    () => templatesApi.list().then((r) => r.data),
  );

  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<QuotationTemplate | null>(null);
  const [form, setForm] = useState<TplForm>(DEFAULT_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<QuotationTemplate | null>(null);
  const [deleting, setDeleting] = useState(false);

  function openCreate() {
    setEditTarget(null);
    setForm(DEFAULT_FORM);
    setFormError('');
    setFormOpen(true);
  }

  function openEdit(t: QuotationTemplate) {
    setEditTarget(t);
    setForm({ name: t.name, headerContent: t.headerContent, footerContent: t.footerContent });
    setFormError('');
    setFormOpen(true);
  }

  async function handleSave() {
    if (!form.name.trim()) { setFormError('Template name is required.'); return; }
    if (!form.headerContent.trim()) { setFormError('Header content is required.'); return; }
    if (!form.footerContent.trim()) { setFormError('Footer content is required.'); return; }
    setSaving(true);
    try {
      if (editTarget) {
        await templatesApi.update(editTarget.id, form);
      } else {
        await templatesApi.create(form);
      }
      setFormOpen(false);
      refresh();
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : 'Failed to save template');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await templatesApi.delete(deleteTarget.id);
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
          <FileText className="w-6 h-6 text-emerald" />
          Quotation Templates
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Pre-configured header and footer text stamped onto generated quotation PDFs.
        </p>
      </div>

      <div className="surface p-4">
        <DataTable<QuotationTemplate>
          columns={columns}
          data={data ?? []}
          isLoading={loading}
          searchKey="name"
          searchPlaceholder="Search templates…"
          emptyMessage="No quotation templates yet."
          toolbar={
            <Button id="add-template-btn" onClick={openCreate}>
              <Plus />
              Add Template
            </Button>
          }
        />
      </div>

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editTarget ? `Edit "${editTarget.name}"` : 'New Quotation Template'}
        description="Header and footer content are printed verbatim on the quotation PDF."
        confirmLabel={editTarget ? 'Update' : 'Create Template'}
        onConfirm={handleSave}
        isConfirming={saving}
        size="lg"
      >
        <div className="space-y-4 py-2">
          {formError && (
            <p className="text-xs text-destructive font-medium">{formError}</p>
          )}
          <FormField label="Template Name" htmlFor="tpl-name" required>
            <Input
              id="tpl-name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Standard Rental Quotation"
              autoFocus
            />
          </FormField>
          {/* Textarea via FormField — same shared component */}
          <FormField
            label="Header Content"
            htmlFor="tpl-header"
            required
            hint="Appears at the top of the quotation PDF. Supports plain text."
          >
            <Textarea
              id="tpl-header"
              value={form.headerContent}
              onChange={(e) => setForm((f) => ({ ...f, headerContent: e.target.value }))}
              placeholder="Company name, address, phone number, tagline…"
              rows={4}
            />
          </FormField>
          <FormField
            label="Footer Content"
            htmlFor="tpl-footer"
            required
            hint="Appears at the bottom — terms, bank details, thank-you note."
          >
            <Textarea
              id="tpl-footer"
              value={form.footerContent}
              onChange={(e) => setForm((f) => ({ ...f, footerContent: e.target.value }))}
              placeholder="Terms & conditions, payment instructions…"
              rows={4}
            />
          </FormField>
        </div>
      </Modal>

      {/* Delete Modal */}
      <Modal
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Template?"
        description={`"${deleteTarget?.name}" will be removed. Quotations using it will be unaffected.`}
        confirmLabel="Delete Template"
        confirmVariant="destructive"
        onConfirm={handleDelete}
        isConfirming={deleting}
        size="sm"
      />
    </div>
  );
}
