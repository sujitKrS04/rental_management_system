import type { Metadata } from "next";

export const metadata: Metadata = { title: "Tenants" };

/**
 * Tenants management page.
 * Phase 1 will populate with DataTable + inline search/filter.
 */
export default function TenantsPage() {
  return (
    <div id="admin-tenants">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-semibold">Tenants</h1>
      </div>
      {/* Phase 1: <DataTable columns={tenantColumns} /> */}
      <p className="text-text-muted text-sm">
        Tenants table will appear here in Phase 1.
      </p>
    </div>
  );
}
