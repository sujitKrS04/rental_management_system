import type { Metadata } from "next";

export const metadata: Metadata = { title: "My Payments" };

/**
 * Tenant portal payments page.
 * Phase 1 will show payment history, pay-now CTA, receipt downloads.
 */
export default function PortalPaymentsPage() {
  return (
    <div id="portal-payments">
      <h1 className="font-display text-2xl font-semibold mb-6">Payments</h1>
      {/* Phase 1: <PaymentHistory />, <PayNowButton /> */}
      <p className="text-text-muted text-sm">
        Your payment history will appear here in Phase 1.
      </p>
    </div>
  );
}
