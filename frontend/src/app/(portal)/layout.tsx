import type { Metadata } from "next";
import { AuthHydrator } from '@/components/auth/AuthHydrator';
import { PortalNav } from '@/components/portal/PortalNav';

export const metadata: Metadata = {
  title: {
    default: "Portal",
    template: "%s | Portal | RMS",
  },
};

/**
 * Tenant portal route group layout.
 * Wraps all (portal)/ routes with the tenant-facing shell.
 * In Phase 1: top nav, footer, auth guard (TENANT role).
 */
export default function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col min-h-screen bg-paper">
      {/* Top nav — Phase 1 will render <PortalNav /> here */}
      <AuthHydrator />
      <PortalNav />

      <main
        id="portal-main"
        className="flex-1 max-w-5xl mx-auto w-full px-4 py-8"
      >
        {children}
      </main>

      <footer className="border-t border-ink/10 py-4 px-6 text-center text-xs text-text-muted">
        © {new Date().getFullYear()} Rental Management System
      </footer>
    </div>
  );
}
