import type { Metadata } from "next";

export const metadata: Metadata = { title: "My Dashboard" };

/**
 * Tenant portal dashboard.
 * Phase 1 will show: active lease summary, next payment due, maintenance requests.
 */
export default function PortalDashboardPage() {
  return (
    <div id="portal-dashboard">
      <h1 className="font-display text-2xl font-semibold mb-6">My Dashboard</h1>
      {/* Phase 1: <LeaseCard />, <PaymentDueCard />, <MaintenanceRequests /> */}
      <p className="text-text-muted text-sm">
        Your dashboard will appear here in Phase 1.
      </p>
    </div>
  );
}
