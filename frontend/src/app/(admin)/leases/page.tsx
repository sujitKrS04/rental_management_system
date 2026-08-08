import type { Metadata } from "next";

export const metadata: Metadata = { title: "Leases" };

/**
 * Leases management page.
 * Phase 1 will populate with KanbanBoard (by status) + DataTable toggle.
 */
export default function LeasesPage() {
  return (
    <div id="admin-leases">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-semibold">Leases</h1>
      </div>
      {/* Phase 1: <KanbanBoard /> / <DataTable /> toggle */}
      <p className="text-text-muted text-sm">
        Leases kanban board will appear here in Phase 1.
      </p>
    </div>
  );
}
