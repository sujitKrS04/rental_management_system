'use client';

/**
 * Pricelists Admin Page
 *
 * DataTable + FormField + Modal reuse:
 *   - DataTable: lists all pricelists with time-scope and item count
 *   - Modal (size="lg"): create/edit pricelist header form
 *   - Modal (size="lg"): manage pricelist items (add product+period+price)
 *   - Modal (size="sm"): delete confirmation
 */

import React, { useState, useRef } from 'react';
import { Plus, ListFilter, Pencil, Trash2, Tag, Star } from 'lucide-react';
import { DataTable, type ColumnDef } from '@/components/domain/DataTable';
import { FormField } from '@/components/domain/FormField';
import { Modal } from '@/components/domain/Modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useApi } from '@/hooks/useApi';
import {
  pricelistsApi,
  productsApi,
  rentalPeriodsApi,
  type PriceList,
  type PriceListItem,
  type Product,
  type RentalPeriod,
} from '@/lib/adminApi';

function fmtDate(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

function fmtCurrency(n: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(n);
}

// ── Column Definitions ────────────────────────────────────────────────────────

function buildColumns(
  onEdit: (pl: PriceList) => void,
  onDelete: (pl: PriceList) => void,
  onItems: (pl: PriceList) => void,
): ColumnDef<PriceList>[] {
  return [
    {
      id: 'name',
      header: 'Pricelist Name',
      accessorKey: 'name',
      sortable: true,
      cell: (row) => (
        <div className="flex items-center gap-2">
          {row.isDefault && (
            <Star className="w-3 h-3 text-violet fill-violet shrink-0" />
          )}
          <span className="font-medium">{row.name}</span>
        </div>
      ),
    },
    {
      id: 'scope',
      header: 'Valid Period',
      cell: (row) => {
        if (!row.validFrom && !row.validTo) {
          return <Badge variant="muted">Always active</Badge>;
        }
        return (
          <span className="tabular-nums text-xs text-muted-foreground">
            {fmtDate(row.validFrom)} → {fmtDate(row.validTo)}
          </span>
        );
      },
      className: 'w-52',
    },
    {
      id: 'items',
      header: 'Items',
      cell: (row) => (
        <Badge variant={row._count.items > 0 ? 'active' : 'muted'}>
          {row._count.items} {row._count.items === 1 ? 'item' : 'items'}
        </Badge>
      ),
      className: 'w-28',
    },
    {
      id: 'actions',
      header: '',
      className: 'w-36',
      cell: (row) => (
        <div className="flex items-center gap-1.5 justify-end">
          <Button
            id={`items-btn-${row.id}`}
            size="icon-sm"
            variant="ghost"
            title="Manage pricing items"
            onClick={(e) => { e.stopPropagation(); onItems(row); }}
          >
            <ListFilter />
          </Button>
          <Button
            id={`edit-pricelist-${row.id}`}
            size="icon-sm"
            variant="ghost"
            title="Edit pricelist"
            onClick={(e) => { e.stopPropagation(); onEdit(row); }}
          >
            <Pencil />
          </Button>
          <Button
            id={`delete-pricelist-${row.id}`}
            size="icon-sm"
            variant="ghost"
            className="text-crimson hover:text-crimson hover:bg-crimson/10"
            title="Delete pricelist"
            onClick={(e) => {
              e.stopPropagation();
              if (!row.isDefault) onDelete(row);
            }}
            disabled={row.isDefault}
          >
            <Trash2 />
          </Button>
        </div>
      ),
    },
  ];
}

function buildItemColumns(
  onDelete: (item: PriceListItem) => void,
): ColumnDef<PriceListItem>[] {
  return [
    {
      id: 'product',
      header: 'Product',
      cell: (row) => <span className="font-medium">{row.product.name}</span>,
    },
    {
      id: 'variant',
      header: 'Variant (SKU)',
      cell: (row) => (
        <span className="font-mono text-xs text-muted-foreground">
          {row.variant?.sku ?? 'All variants'}
        </span>
      ),
    },
    {
      id: 'period',
      header: 'Period',
      cell: (row) => (
        <Badge variant="outline">
          {row.rentalPeriod.name}
        </Badge>
      ),
    },
    {
      id: 'price',
      header: 'Price / Unit',
      cell: (row) => (
        <span className="tabular-nums font-medium">
          {fmtCurrency(row.pricePerUnit)}
        </span>
      ),
      className: 'w-32 text-right',
    },
    {
      id: 'actions',
      header: '',
      className: 'w-16',
      cell: (row) => (
        <Button
          id={`delete-item-${row.id}`}
          size="icon-sm"
          variant="ghost"
          className="text-crimson hover:text-crimson hover:bg-crimson/10"
          onClick={(e) => { e.stopPropagation(); onDelete(row); }}
        >
          <Trash2 />
        </Button>
      ),
    },
  ];
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function PricelistsPage() {
  const { data: pricelists, loading, refresh } = useApi(
    () => pricelistsApi.list().then((r) => r.data),
  );
  const { data: products } = useApi(() => productsApi.list().then((r) => r.data));
  const { data: periods } = useApi(() => rentalPeriodsApi.list().then((r) => r.data));

  // Form modal
  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<PriceList | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const nameRef = useRef<HTMLInputElement>(null);
  const validFromRef = useRef<HTMLInputElement>(null);
  const validToRef = useRef<HTMLInputElement>(null);
  const isDefaultRef = useRef<HTMLInputElement>(null);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<PriceList | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Items modal
  const [itemsTarget, setItemsTarget] = useState<PriceList | null>(null);
  const [itemForm, setItemForm] = useState({
    productId: '',
    variantId: '',
    rentalPeriodId: '',
    pricePerUnit: '',
  });
  const [itemError, setItemError] = useState('');
  const [savingItem, setSavingItem] = useState(false);

  // ── CRUD handlers ─────────────────────────────────────────────────────────

  function openCreate() {
    setEditTarget(null);
    setFormError('');
    setFormOpen(true);
  }

  function openEdit(pl: PriceList) {
    setEditTarget(pl);
    setFormError('');
    setFormOpen(true);
  }

  async function handleSave() {
    const name = nameRef.current?.value.trim() ?? '';
    if (!name) { setFormError('Pricelist name is required.'); return; }
    setSaving(true);
    try {
      const body = {
        name,
        isDefault: isDefaultRef.current?.checked,
        validFrom: validFromRef.current?.value || null,
        validTo: validToRef.current?.value || null,
      };
      if (editTarget) {
        await pricelistsApi.update(editTarget.id, body);
      } else {
        await pricelistsApi.create(body);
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
      await pricelistsApi.delete(deleteTarget.id);
      setDeleteTarget(null);
      refresh();
    } finally {
      setDeleting(false);
    }
  }

  async function handleAddItem() {
    if (!itemsTarget) return;
    if (!itemForm.productId || !itemForm.rentalPeriodId || !itemForm.pricePerUnit) {
      setItemError('Product, Period, and Price are required.');
      return;
    }
    setSavingItem(true);
    try {
      await pricelistsApi.createItem(itemsTarget.id, {
        productId: itemForm.productId,
        variantId: itemForm.variantId || null,
        rentalPeriodId: itemForm.rentalPeriodId,
        pricePerUnit: parseFloat(itemForm.pricePerUnit),
      });
      setItemForm({ productId: '', variantId: '', rentalPeriodId: '', pricePerUnit: '' });
      setItemError('');
      refresh();
      // Refresh itemsTarget
      const refreshed = await pricelistsApi.list().then((r) =>
        r.data.find((p) => p.id === itemsTarget.id),
      );
      if (refreshed) setItemsTarget(refreshed);
    } catch (e: unknown) {
      setItemError(e instanceof Error ? e.message : 'Failed to add item');
    } finally {
      setSavingItem(false);
    }
  }

  async function handleDeleteItem(item: PriceListItem) {
    await pricelistsApi.deleteItem(item.id);
    refresh();
    if (itemsTarget) {
      const refreshed = await pricelistsApi.list().then((r) =>
        r.data.find((p) => p.id === itemsTarget.id),
      );
      if (refreshed) setItemsTarget(refreshed);
    }
  }

  const columns = buildColumns(openEdit, setDeleteTarget, setItemsTarget);
  const itemColumns = buildItemColumns(handleDeleteItem);

  // Product variants for selected product
  const selectedProduct = (products ?? []).find((p) => p.id === itemForm.productId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight flex items-center gap-2">
          <Tag className="w-6 h-6 text-emerald" />
          Pricelists
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Configure time-scoped pricelists and per-product rental pricing.
        </p>
      </div>

      <div className="surface p-4">
        <DataTable<PriceList>
          columns={columns}
          data={pricelists ?? []}
          isLoading={loading}
          searchKey="name"
          searchPlaceholder="Search pricelists…"
          emptyMessage="No pricelists yet. Create the first one."
          toolbar={
            <Button id="add-pricelist-btn" onClick={openCreate}>
              <Plus />
              Add Pricelist
            </Button>
          }
        />
      </div>

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editTarget ? `Edit "${editTarget.name}"` : 'New Pricelist'}
        description="Optionally scope a pricelist to a date range (e.g. seasonal pricing)."
        confirmLabel={editTarget ? 'Update' : 'Create Pricelist'}
        onConfirm={handleSave}
        isConfirming={saving}
        size="md"
      >
        <div className="space-y-4 py-2">
          {formError && (
            <p className="text-xs text-destructive font-medium">{formError}</p>
          )}
          <FormField label="Pricelist Name" htmlFor="pl-name" required>
            <Input
              id="pl-name"
              ref={nameRef}
              defaultValue={editTarget?.name ?? ''}
              placeholder="e.g. Standard 2025"
              autoFocus
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Valid From" htmlFor="pl-from" hint="Leave blank for always active">
              <Input
                id="pl-from"
                type="date"
                ref={validFromRef}
                defaultValue={editTarget?.validFrom?.slice(0, 10) ?? ''}
              />
            </FormField>
            <FormField label="Valid To" htmlFor="pl-to">
              <Input
                id="pl-to"
                type="date"
                ref={validToRef}
                defaultValue={editTarget?.validTo?.slice(0, 10) ?? ''}
              />
            </FormField>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <input
              id="pl-default"
              type="checkbox"
              ref={isDefaultRef}
              defaultChecked={editTarget?.isDefault ?? false}
              className="accent-emerald w-4 h-4"
            />
            <label htmlFor="pl-default" className="text-sm font-medium cursor-pointer">
              Set as default pricelist
            </label>
          </div>
        </div>
      </Modal>

      {/* Delete Modal */}
      <Modal
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Pricelist?"
        description={`"${deleteTarget?.name}" and all its pricing items will be removed.`}
        confirmLabel="Delete Pricelist"
        confirmVariant="destructive"
        onConfirm={handleDelete}
        isConfirming={deleting}
        size="sm"
      />

      {/* Items Management Modal */}
      <Modal
        open={!!itemsTarget}
        onOpenChange={(open) => !open && setItemsTarget(null)}
        title={`Pricing Items — ${itemsTarget?.name}`}
        description="Define price-per-unit for each product × rental period combination."
        hideFooter
        size="lg"
      >
        {itemsTarget && (
          <div className="space-y-5 py-2">
            <DataTable<PriceListItem>
              columns={itemColumns}
              data={itemsTarget.items}
              isLoading={false}
              emptyMessage="No pricing items yet."
            />

            <div className="border-t border-border pt-4">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-3">
                Add Pricing Item
              </p>
              {itemError && (
                <p className="text-xs text-destructive mb-2">{itemError}</p>
              )}
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Product" htmlFor="item-product" required>
                  <Select
                    id="item-product"
                    value={itemForm.productId}
                    onChange={(e) =>
                      setItemForm((f) => ({ ...f, productId: e.target.value, variantId: '' }))
                    }
                  >
                    <option value="">Select product…</option>
                    {(products ?? []).map((p: Product) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </Select>
                </FormField>

                <FormField label="Variant (optional)" htmlFor="item-variant">
                  <Select
                    id="item-variant"
                    value={itemForm.variantId}
                    onChange={(e) =>
                      setItemForm((f) => ({ ...f, variantId: e.target.value }))
                    }
                    disabled={!selectedProduct}
                  >
                    <option value="">All variants</option>
                    {(selectedProduct?.variants ?? []).map((v) => (
                      <option key={v.id} value={v.id}>{v.sku}</option>
                    ))}
                  </Select>
                </FormField>

                <FormField label="Rental Period" htmlFor="item-period" required>
                  <Select
                    id="item-period"
                    value={itemForm.rentalPeriodId}
                    onChange={(e) =>
                      setItemForm((f) => ({ ...f, rentalPeriodId: e.target.value }))
                    }
                  >
                    <option value="">Select period…</option>
                    {(periods ?? []).map((rp: RentalPeriod) => (
                      <option key={rp.id} value={rp.id}>
                        {rp.name} ({rp.duration} {rp.unit.toLowerCase()})
                      </option>
                    ))}
                  </Select>
                </FormField>

                <FormField label="Price per Unit (₹)" htmlFor="item-price" required>
                  <Input
                    id="item-price"
                    type="number"
                    min={0}
                    step="0.01"
                    className="font-mono"
                    value={itemForm.pricePerUnit}
                    onChange={(e) =>
                      setItemForm((f) => ({ ...f, pricePerUnit: e.target.value }))
                    }
                    placeholder="0.00"
                  />
                </FormField>
              </div>
              <Button
                id="add-item-btn"
                className="mt-3"
                onClick={handleAddItem}
                disabled={savingItem}
              >
                <Plus />
                {savingItem ? 'Adding…' : 'Add Item'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
