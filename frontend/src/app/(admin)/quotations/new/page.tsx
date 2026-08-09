'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ClipboardList, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/domain/FormField';
import { Input } from '@/components/ui/input';
import { useApi } from '@/hooks/useApi';
import { quotationsApi, type PortalUser, type QuotationTemplate } from '@/lib/adminApi';

// Default valid-until = today + 30 days
function defaultValidUntil() {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return d.toISOString().slice(0, 10);
}

export default function NewQuotationPage() {
  const router = useRouter();

  const { data: customers, loading: loadingCust } = useApi(
    () => quotationsApi.customers().then((r) => r.data),
  );
  const { data: templates, loading: loadingTmpl } = useApi(
    () => quotationsApi.templates().then((r) => r.data),
  );

  const [customerId, setCustomerId] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [validUntil, setValidUntil] = useState(defaultValidUntil());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Filtered customer list from search
  const filteredCustomers = (customers ?? []).filter((c: PortalUser) => {
    const q = customerSearch.toLowerCase();
    return (
      `${c.firstName} ${c.lastName}`.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q)
    );
  });

  async function handleCreate() {
    if (!customerId) { setError('Please select a customer.'); return; }
    setSubmitting(true);
    setError('');
    try {
      const res = await quotationsApi.create({
        customerId,
        templateId: templateId || undefined,
        validUntil: validUntil ? new Date(validUntil).toISOString() : undefined,
      });
      router.push(`/quotations/${res.data.id}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to create quotation.');
      setSubmitting(false);
    }
  }

  const selectedCustomer = customers?.find((c: PortalUser) => c.id === customerId);

  return (
    <div className="space-y-6 max-w-xl">
      {/* Header */}
      <div>
        <button
          onClick={() => router.push('/quotations')}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Quotations
        </button>
        <h1 className="font-display text-2xl font-semibold tracking-tight flex items-center gap-2">
          <ClipboardList className="w-6 h-6 text-emerald" />
          New Quotation
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Create a draft quotation. You&apos;ll add line items on the next screen.
        </p>
      </div>

      <div className="surface p-6 space-y-5">
        {/* Customer picker */}
        <div className="space-y-2">
          <FormField label="Customer" htmlFor="customer-search" required>
            <Input
              id="customer-search"
              placeholder={loadingCust ? 'Loading customers…' : 'Search by name or email…'}
              value={customerSearch}
              onChange={(e) => { setCustomerSearch(e.target.value); setCustomerId(''); }}
              disabled={loadingCust}
            />
          </FormField>

          {/* Customer dropdown */}
          {customerSearch && !customerId && filteredCustomers.length > 0 && (
            <div className="border border-border bg-card shadow-lg max-h-48 overflow-y-auto">
              {filteredCustomers.map((c: PortalUser) => (
                <button
                  key={c.id}
                  id={`customer-option-${c.id}`}
                  className="w-full flex items-start gap-3 px-4 py-2.5 text-left hover:bg-muted transition-colors border-b border-border last:border-0"
                  onClick={() => {
                    setCustomerId(c.id);
                    setCustomerSearch(`${c.firstName} ${c.lastName}`);
                  }}
                >
                  <div className="w-7 h-7 bg-emerald/10 text-emerald flex items-center justify-center text-xs font-bold shrink-0">
                    {c.firstName[0]}{c.lastName[0]}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{c.firstName} {c.lastName}</p>
                    <p className="text-xs text-muted-foreground truncate">{c.email}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
          {customerSearch && !customerId && filteredCustomers.length === 0 && !loadingCust && (
            <p className="text-xs text-muted-foreground px-1">No portal users found matching &ldquo;{customerSearch}&rdquo;</p>
          )}
          {selectedCustomer && (
            <p className="text-xs text-emerald font-medium px-1">
              ✓ {selectedCustomer.firstName} {selectedCustomer.lastName} — {selectedCustomer.email}
            </p>
          )}
        </div>

        {/* Template selector */}
        <FormField label="Quotation Template" htmlFor="template-select" hint="Optional — applies header/footer to the print view">
          <select
            id="template-select"
            className="w-full h-9 border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            value={templateId}
            onChange={(e) => setTemplateId(e.target.value)}
            disabled={loadingTmpl}
          >
            <option value="">— No template —</option>
            {(templates ?? []).map((t: QuotationTemplate) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </FormField>

        {/* Valid until */}
        <FormField label="Valid Until" htmlFor="valid-until" hint="Customer must confirm before this date">
          <Input
            id="valid-until"
            type="date"
            value={validUntil}
            min={new Date().toISOString().slice(0, 10)}
            onChange={(e) => setValidUntil(e.target.value)}
          />
        </FormField>

        {error && (
          <p className="text-xs text-crimson bg-crimson/5 border border-crimson/20 px-3 py-2">{error}</p>
        )}

        <Button
          id="create-quotation-submit"
          className="w-full"
          disabled={!customerId || submitting}
          onClick={handleCreate}
        >
          {submitting ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Creating…</>
          ) : (
            'Create Draft & Add Lines →'
          )}
        </Button>
      </div>
    </div>
  );
}
