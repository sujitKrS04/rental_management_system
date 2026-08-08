import type { Metadata } from 'next';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { AuthHydrator } from '@/components/auth/AuthHydrator';

export const metadata: Metadata = {
  title: { default: 'Admin', template: '%s — RMS Admin' },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden bg-[#EDEDE7]">
      <AuthHydrator />
      <AdminSidebar />

      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <AdminHeader />

        <main
          id="admin-main"
          className="flex-1 overflow-y-auto p-6 bg-paper"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
