'use client';

import { useState, useCallback } from 'react';
import {
  MapPin, Plus, Trash2, CheckCircle2, Loader2,
  Star, PencilLine, AlertTriangle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormField } from '@/components/domain/FormField';
import { Modal } from '@/components/domain/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { useApi } from '@/hooks/useApi';
import { portalProfileApi, type Address, type AddressInput } from '@/lib/portalApi';

// ── Address form (shared by create & edit) ────────────────────────────────────

const EMPTY_FORM: AddressInput = {
  line1: '', line2: '', city: '', state: '',
  postalCode: '', country: 'India', phone: '', isDefault: false,
};

function AddressForm({
  initial,
  onSubmit,
  submitting,
  error,
  submitLabel,
}: {
  initial: AddressInput;
  onSubmit: (v: AddressInput) => void;
  submitting: boolean;
  error: string;
  submitLabel: string;
}) {
  const [form, setForm] = useState<AddressInput>(initial);
  const set = (k: keyof AddressInput) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="space-y-3">
      <FormField label="Address Line 1" htmlFor="addr-line1" required>
        <Input id="addr-line1" placeholder="Door / Flat / Building" value={form.line1} onChange={set('line1')} />
      </FormField>
      <FormField label="Address Line 2" htmlFor="addr-line2">
        <Input id="addr-line2" placeholder="Street, Area (optional)" value={form.line2 ?? ''} onChange={set('line2')} />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="City" htmlFor="addr-city" required>
          <Input id="addr-city" value={form.city} onChange={set('city')} />
        </FormField>
        <FormField label="State" htmlFor="addr-state" required>
          <Input id="addr-state" value={form.state} onChange={set('state')} />
        </FormField>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Postal Code" htmlFor="addr-pin" required>
          <Input id="addr-pin" value={form.postalCode} onChange={set('postalCode')} />
        </FormField>
        <FormField label="Country" htmlFor="addr-country" required>
          <Input id="addr-country" value={form.country} onChange={set('country')} />
        </FormField>
      </div>
      <FormField label="Phone" htmlFor="addr-phone" required>
        <Input id="addr-phone" type="tel" value={form.phone} onChange={set('phone')} placeholder="+91 XXXXX XXXXX" />
      </FormField>

      <label className="flex items-center gap-2 cursor-pointer text-sm">
        <input
          id="addr-default"
          type="checkbox"
          checked={form.isDefault ?? false}
          onChange={(e) => setForm((f) => ({ ...f, isDefault: e.target.checked }))}
          className="w-3.5 h-3.5 accent-emerald"
        />
        <span className="text-foreground/80">Set as default delivery address</span>
      </label>

      {error && (
        <div className="flex items-center gap-2 text-xs text-crimson bg-crimson/5 border border-crimson/20 px-3 py-2">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          {error}
        </div>
      )}

      <Button
        id="addr-submit-btn"
        className="w-full"
        disabled={submitting || !form.line1 || !form.city || !form.state || !form.postalCode || !form.phone}
        onClick={() => onSubmit(form)}
      >
        {submitting
          ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</>
          : submitLabel}
      </Button>
    </div>
  );
}

// ── Address card ──────────────────────────────────────────────────────────────

function AddressCard({
  address,
  onEdit,
  onDelete,
  onSetDefault,
  deleting,
  settingDefault,
}: {
  address: Address;
  onEdit: () => void;
  onDelete: () => void;
  onSetDefault: () => void;
  deleting: boolean;
  settingDefault: boolean;
}) {
  return (
    <div className={`surface p-4 relative transition-all
      ${address.isDefault ? 'border-emerald/40 bg-emerald/[0.02]' : ''}`}>
      {/* Default badge */}
      {address.isDefault && (
        <span className="absolute top-3 right-3 flex items-center gap-1 text-[10px] font-bold text-emerald bg-emerald/10 border border-emerald/30 px-2 py-0.5">
          <Star className="w-2.5 h-2.5 fill-emerald" />
          Default
        </span>
      )}

      <div className="flex items-start gap-3 pr-20">
        <MapPin className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" strokeWidth={1.5} />
        <div className="text-sm space-y-0.5">
          <p className="font-medium text-foreground">{address.line1}</p>
          {address.line2 && <p className="text-muted-foreground">{address.line2}</p>}
          <p className="text-muted-foreground">
            {address.city}, {address.state} — {address.postalCode}
          </p>
          <p className="text-muted-foreground">{address.country}</p>
          <p className="font-mono text-xs text-muted-foreground mt-1">{address.phone}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border">
        <button
          id={`addr-edit-${address.id}`}
          onClick={onEdit}
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <PencilLine className="w-3 h-3" />
          Edit
        </button>

        {!address.isDefault && (
          <button
            id={`addr-default-${address.id}`}
            onClick={onSetDefault}
            disabled={settingDefault}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-emerald transition-colors disabled:opacity-40"
          >
            {settingDefault
              ? <Loader2 className="w-3 h-3 animate-spin" />
              : <CheckCircle2 className="w-3 h-3" />}
            Set as Default
          </button>
        )}

        <button
          id={`addr-delete-${address.id}`}
          onClick={onDelete}
          disabled={deleting}
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-crimson transition-colors ml-auto disabled:opacity-40"
        >
          {deleting
            ? <Loader2 className="w-3 h-3 animate-spin" />
            : <Trash2 className="w-3 h-3" />}
          Remove
        </button>
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function MyAddressesPage() {
  const { data: addresses, loading, error, refresh } = useApi(
    () => portalProfileApi.getAddresses().then((r) => r.data),
  );

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Address | null>(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [defaultingId, setDefaultingId] = useState<string | null>(null);

  const handleCreate = useCallback(async (input: AddressInput) => {
    setFormSubmitting(true);
    setFormError('');
    try {
      await portalProfileApi.createAddress(input);
      setCreateOpen(false);
      refresh();
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : 'Failed to save address.');
    } finally {
      setFormSubmitting(false);
    }
  }, [refresh]);

  const handleEdit = useCallback(async (input: AddressInput) => {
    if (!editTarget) return;
    setFormSubmitting(true);
    setFormError('');
    try {
      await portalProfileApi.updateAddress(editTarget.id, input);
      setEditTarget(null);
      refresh();
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : 'Failed to update address.');
    } finally {
      setFormSubmitting(false);
    }
  }, [editTarget, refresh]);

  const handleDelete = useCallback(async (id: string) => {
    setDeletingId(id);
    try {
      await portalProfileApi.deleteAddress(id);
      refresh();
    } catch (_e) {
      // silently fail — could show toast
    } finally {
      setDeletingId(null);
    }
  }, [refresh]);

  const handleSetDefault = useCallback(async (id: string) => {
    setDefaultingId(id);
    try {
      await portalProfileApi.setDefaultAddress(id);
      refresh();
    } catch (_e) {
      // silently fail
    } finally {
      setDefaultingId(null);
    }
  }, [refresh]);

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight flex items-center gap-2">
            <MapPin className="w-6 h-6 text-emerald" />
            My Addresses
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage your saved delivery addresses.
          </p>
        </div>
        <Button id="add-address-btn" onClick={() => { setFormError(''); setCreateOpen(true); }}>
          <Plus className="w-4 h-4" />
          Add Address
        </Button>
      </div>

      {loading && (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="surface h-32 animate-pulse bg-muted/40" />
          ))}
        </div>
      )}

      {error && (
        <div className="surface p-4 text-sm text-crimson border-crimson/20 bg-crimson/5">{error}</div>
      )}

      {!loading && addresses && addresses.length === 0 && (
        <EmptyState
          icon={MapPin}
          title="No Saved Addresses"
          description="Save a delivery address to make equipment checkout fast and effortless."
          action={{
            label: "Add Your First Address",
            onClick: () => { setFormError(''); setCreateOpen(true); },
            icon: Plus,
          }}
        />
      )}

      {!loading && addresses && addresses.length > 0 && (
        <div className="space-y-3">
          {addresses.map((addr, idx) => (
            <div
              key={addr.id}
              className={`animate-stagger stagger-${Math.min(idx + 1, 8)}`}
            >
              <AddressCard
                address={addr}
                onEdit={() => { setFormError(''); setEditTarget(addr); }}
                onDelete={() => handleDelete(addr.id)}
                onSetDefault={() => handleSetDefault(addr.id)}
                deleting={deletingId === addr.id}
                settingDefault={defaultingId === addr.id}
              />
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      <Modal
        open={createOpen}
        onOpenChange={(open) => { setCreateOpen(open); if (!open) setFormError(''); }}
        title="Add New Address"
        hideFooter
        size="lg"
      >
        <AddressForm
          initial={EMPTY_FORM}
          onSubmit={handleCreate}
          submitting={formSubmitting}
          error={formError}
          submitLabel="Save Address"
        />
      </Modal>

      {/* Edit Modal */}
      {editTarget && (
        <Modal
          open={!!editTarget}
          onOpenChange={(open) => { if (!open) { setEditTarget(null); setFormError(''); } }}
          title="Edit Address"
          hideFooter
          size="lg"
        >
          <AddressForm
            initial={{
              line1: editTarget.line1,
              line2: editTarget.line2 ?? '',
              city: editTarget.city,
              state: editTarget.state,
              postalCode: editTarget.postalCode,
              country: editTarget.country,
              phone: editTarget.phone,
              isDefault: editTarget.isDefault,
            }}
            onSubmit={handleEdit}
            submitting={formSubmitting}
            error={formError}
            submitLabel="Update Address"
          />
        </Modal>
      )}
    </div>
  );
}
