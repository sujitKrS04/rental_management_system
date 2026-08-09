'use client';

/**
 * Products Admin Page
 *
 * Demonstrates DataTable + FormField + Modal reuse:
 *   - DataTable: lists all products with variant count
 *   - Modal (size="lg"): create/edit product form using FormField
 *   - Modal (size="sm"): delete confirmation
 *   - Sub-Modal (size="lg"): manage variants for a product (nested DataTable + FormField)
 */

import React, { useState, useRef } from 'react';
import { Plus, Layers, Pencil, Trash2, Package } from 'lucide-react';
import { DataTable, type ColumnDef } from '@/components/domain/DataTable';
import { FormField } from '@/components/domain/FormField';
import { Modal } from '@/components/domain/Modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useApi } from '@/hooks/useApi';
import {
  productsApi,
  type Product,
  type ProductVariant,
} from '@/lib/adminApi';

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

// ── Column Definitions ────────────────────────────────────────────────────────

function buildColumns(
  onEdit: (p: Product) => void,
  onDelete: (p: Product) => void,
  onVariants: (p: Product) => void,
): ColumnDef<Product>[] {
  return [
    {
      id: 'name',
      header: 'Product Name',
      accessorKey: 'name',
      sortable: true,
      cell: (row) => (
        <span className="font-medium text-foreground">{row.name}</span>
      ),
    },
    {
      id: 'description',
      header: 'Description',
      accessorKey: 'description',
      cell: (row) => (
        <span className="text-muted-foreground line-clamp-1 max-w-xs">
          {row.description ?? <em className="opacity-50">—</em>}
        </span>
      ),
    },
    {
      id: 'variants',
      header: 'Variants',
      cell: (row) => (
        <Badge variant={row._count.variants > 0 ? 'active' : 'muted'}>
          {row._count.variants} {row._count.variants === 1 ? 'variant' : 'variants'}
        </Badge>
      ),
      className: 'w-32',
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
      className: 'w-36',
      cell: (row) => (
        <div className="flex items-center gap-1.5 justify-end">
          <Button
            id={`variants-btn-${row.id}`}
            size="icon-sm"
            variant="ghost"
            title="Manage variants"
            onClick={(e) => { e.stopPropagation(); onVariants(row); }}
          >
            <Layers />
          </Button>
          <Button
            id={`edit-product-${row.id}`}
            size="icon-sm"
            variant="ghost"
            title="Edit product"
            onClick={(e) => { e.stopPropagation(); onEdit(row); }}
          >
            <Pencil />
          </Button>
          <Button
            id={`delete-product-${row.id}`}
            size="icon-sm"
            variant="ghost"
            title="Delete product"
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

// ── Variant sub-columns ───────────────────────────────────────────────────────

function buildVariantColumns(
  onDeleteVariant: (v: ProductVariant) => void,
): ColumnDef<ProductVariant>[] {
  return [
    {
      id: 'sku',
      header: 'SKU',
      accessorKey: 'sku',
      sortable: true,
      cell: (row) => <code className="font-mono text-xs">{row.sku}</code>,
    },
    {
      id: 'barcode',
      header: 'Barcode',
      accessorKey: 'barcode',
      cell: (row) => (
        <span className="font-mono text-xs text-muted-foreground">
          {row.barcode ?? '—'}
        </span>
      ),
    },
    {
      id: 'stock',
      header: 'Stock',
      accessorKey: 'stockQuantity',
      sortable: true,
      cell: (row) => (
        <Badge variant={row.stockQuantity > 0 ? 'active' : 'warning'}>
          {row.stockQuantity}
        </Badge>
      ),
      className: 'w-24',
    },
    {
      id: 'attributes',
      header: 'Attributes',
      cell: (row) =>
        row.attributeValues.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {row.attributeValues.map((av) => (
              <Badge key={av.id} variant="outline" className="text-xs">
                {av.attributeValue.attribute.name}: {av.attributeValue.value}
              </Badge>
            ))}
          </div>
        ) : (
          <span className="text-muted-foreground text-xs">—</span>
        ),
    },
    {
      id: 'actions',
      header: '',
      className: 'w-16',
      cell: (row) => (
        <Button
          id={`delete-variant-${row.id}`}
          size="icon-sm"
          variant="ghost"
          className="text-crimson hover:text-crimson hover:bg-crimson/10"
          onClick={(e) => { e.stopPropagation(); onDeleteVariant(row); }}
        >
          <Trash2 />
        </Button>
      ),
    },
  ];
}

// ── Page Component ─────────────────────────────────────────────────────────────

export default function ProductsPage() {
  const { data, loading, refresh } = useApi(() =>
    productsApi.list().then((r) => r.data),
  );

  // Product form state
  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const descRef = useRef<HTMLInputElement>(null);
  const [formError, setFormError] = useState('');

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Variants modal
  const [variantsProduct, setVariantsProduct] = useState<Product | null>(null);
  const [variantForm, setVariantForm] = useState({ sku: '', barcode: '', stock: '0' });
  const [variantError, setVariantError] = useState('');
  const [savingVariant, setSavingVariant] = useState(false);
  const [_deletingVariantId, setDeletingVariantId] = useState<string | null>(null);

  // ── Product CRUD ─────────────────────────────────────────────────────────

  function openCreate() {
    setEditTarget(null);
    setFormError('');
    setFormOpen(true);
  }

  function openEdit(p: Product) {
    setEditTarget(p);
    setFormError('');
    setFormOpen(true);
  }

  async function handleSaveProduct() {
    const name = nameRef.current?.value.trim() ?? '';
    const description = descRef.current?.value.trim() || undefined;
    if (!name) { setFormError('Product name is required.'); return; }
    setSaving(true);
    try {
      if (editTarget) {
        await productsApi.update(editTarget.id, { name, description });
      } else {
        await productsApi.create({ name, description });
      }
      setFormOpen(false);
      refresh();
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : 'Failed to save product');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteProduct() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await productsApi.delete(deleteTarget.id);
      setDeleteTarget(null);
      refresh();
    } finally {
      setDeleting(false);
    }
  }

  // ── Variant CRUD ──────────────────────────────────────────────────────────

  async function handleAddVariant() {
    if (!variantsProduct) return;
    if (!variantForm.sku.trim()) { setVariantError('SKU is required'); return; }
    setSavingVariant(true);
    try {
      await productsApi.createVariant(variantsProduct.id, {
        sku: variantForm.sku.trim(),
        barcode: variantForm.barcode.trim() || undefined,
        stockQuantity: parseInt(variantForm.stock, 10) || 0,
      });
      setVariantForm({ sku: '', barcode: '', stock: '0' });
      setVariantError('');
      refresh();
      // Update local variantsProduct reference
      const refreshed = await productsApi.list().then((r) =>
        r.data.find((p) => p.id === variantsProduct.id),
      );
      if (refreshed) setVariantsProduct(refreshed);
    } catch (e: unknown) {
      setVariantError(e instanceof Error ? e.message : 'Failed to add variant');
    } finally {
      setSavingVariant(false);
    }
  }

  async function handleDeleteVariant(v: ProductVariant) {
    setDeletingVariantId(v.id);
    try {
      await productsApi.deleteVariant(v.id);
      refresh();
      if (variantsProduct) {
        const refreshed = await productsApi.list().then((r) =>
          r.data.find((p) => p.id === variantsProduct.id),
        );
        if (refreshed) setVariantsProduct(refreshed);
      }
    } finally {
      setDeletingVariantId(null);
    }
  }

  // ── Column defs (memoised with stable callbacks) ──────────────────────────

  const columns = buildColumns(openEdit, setDeleteTarget, setVariantsProduct);
  const variantColumns = buildVariantColumns(handleDeleteVariant);

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight flex items-center gap-2">
            <Package className="w-6 h-6 text-emerald" />
            Products
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage the rental product catalog and SKU variants.
          </p>
        </div>
      </div>

      {/* Data Table — shared component */}
      <div className="surface p-4">
        <DataTable<Product>
          columns={columns}
          data={data ?? []}
          isLoading={loading}
          searchKey="name"
          searchPlaceholder="Search products…"
          emptyMessage="No products yet. Add your first product."
          toolbar={
            <Button id="add-product-btn" onClick={openCreate}>
              <Plus />
              Add Product
            </Button>
          }
        />
      </div>

      {/* ── Create / Edit Modal — uses FormField ── */}
      <Modal
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editTarget ? `Edit "${editTarget.name}"` : 'New Product'}
        description="Products group SKU variants. Add variants after creating the product."
        confirmLabel={editTarget ? 'Update' : 'Create Product'}
        onConfirm={handleSaveProduct}
        isConfirming={saving}
        size="md"
      >
        <div className="space-y-4 py-2">
          {formError && (
            <p className="text-xs text-destructive font-medium">{formError}</p>
          )}
          {/* FormField — shared component */}
          <FormField label="Product Name" htmlFor="product-name" required>
            <Input
              id="product-name"
              ref={nameRef}
              defaultValue={editTarget?.name ?? ''}
              placeholder="e.g. Nikon D850 Camera"
              autoFocus
            />
          </FormField>
          <FormField
            label="Description"
            htmlFor="product-description"
            hint="Optional — shown on quotations and customer portal."
          >
            <Input
              id="product-description"
              ref={descRef}
              defaultValue={editTarget?.description ?? ''}
              placeholder="Short product description…"
            />
          </FormField>
        </div>
      </Modal>

      {/* ── Delete Confirmation Modal ── */}
      <Modal
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Product?"
        description={`"${deleteTarget?.name}" and all its variants will be permanently removed.`}
        confirmLabel="Delete Product"
        confirmVariant="destructive"
        onConfirm={handleDeleteProduct}
        isConfirming={deleting}
        size="sm"
      />

      {/* ── Variants Management Modal — nested DataTable + FormField ── */}
      <Modal
        open={!!variantsProduct}
        onOpenChange={(open) => !open && setVariantsProduct(null)}
        title={`Variants — ${variantsProduct?.name}`}
        description="Each variant has its own SKU, barcode, and stock level."
        hideFooter
        size="lg"
      >
        {variantsProduct && (
          <div className="space-y-5 py-2">
            {/* Variant DataTable — shares the same component */}
            <DataTable<ProductVariant>
              columns={variantColumns}
              data={variantsProduct.variants}
              isLoading={false}
              emptyMessage="No variants yet."
            />

            {/* Add variant inline form */}
            <div className="border-t border-border pt-4">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-3">
                Add Variant
              </p>
              {variantError && (
                <p className="text-xs text-destructive mb-2">{variantError}</p>
              )}
              <div className="grid grid-cols-3 gap-3">
                <FormField label="SKU" htmlFor="variant-sku" required>
                  <Input
                    id="variant-sku"
                    value={variantForm.sku}
                    onChange={(e) =>
                      setVariantForm((f) => ({ ...f, sku: e.target.value }))
                    }
                    placeholder="CAM-001-BLK"
                  />
                </FormField>
                <FormField label="Barcode" htmlFor="variant-barcode">
                  <Input
                    id="variant-barcode"
                    value={variantForm.barcode}
                    onChange={(e) =>
                      setVariantForm((f) => ({ ...f, barcode: e.target.value }))
                    }
                    placeholder="Optional"
                  />
                </FormField>
                <FormField label="Stock Qty" htmlFor="variant-stock">
                  <Input
                    id="variant-stock"
                    type="number"
                    min={0}
                    value={variantForm.stock}
                    onChange={(e) =>
                      setVariantForm((f) => ({ ...f, stock: e.target.value }))
                    }
                  />
                </FormField>
              </div>
              <Button
                id="add-variant-btn"
                className="mt-3"
                onClick={handleAddVariant}
                disabled={savingVariant}
              >
                <Plus />
                {savingVariant ? 'Adding…' : 'Add Variant'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
