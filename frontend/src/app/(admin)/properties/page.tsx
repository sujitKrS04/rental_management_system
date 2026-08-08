import type { Metadata } from "next";

export const metadata: Metadata = { title: "Properties" };

/**
 * Properties management page.
 * Phase 1 will populate with DataTable listing all properties + units.
 */
export default function PropertiesPage() {
  return (
    <div id="admin-properties">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-semibold">Properties</h1>
        {/* Phase 1: <Button>Add Property</Button> */}
      </div>
      {/* Phase 1: <DataTable columns={propertyColumns} /> */}
      <p className="text-text-muted text-sm">
        Properties table will appear here in Phase 1.
      </p>
    </div>
  );
}
