'use client';

import { Bell, Search } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

interface AdminHeaderProps {
  title?: string;
}

export function AdminHeader({ title: _title }: AdminHeaderProps) {
  const { user } = useAuth();

  return (
    <header
      id="admin-header"
      className="h-14 flex items-center justify-between px-6 border-b border-ink/8 bg-paper shrink-0"
    >
      {/* Page title (set per-page) */}
      <div />

      <div className="flex items-center gap-3">
        {/* Search trigger */}
        <button className="flex items-center gap-2 px-3 py-1.5 border border-ink/10 text-text-muted text-xs hover:border-ink/20 hover:text-ink transition-colors">
          <Search className="w-3 h-3" />
          <span className="hidden sm:inline">Search</span>
          <kbd className="hidden sm:inline ml-2 font-mono text-[10px] border border-ink/10 px-1 py-0.5">⌘K</kbd>
        </button>

        {/* Notifications */}
        <button className="relative p-2 text-text-muted hover:text-ink transition-colors">
          <Bell className="w-4 h-4" strokeWidth={1.75} />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-crimson rounded-full" />
        </button>

        {/* Avatar */}
        <div className="flex items-center gap-2 pl-1">
          <div className="w-7 h-7 bg-emerald flex items-center justify-center text-paper text-xs font-bold">
            {user?.firstName?.[0]}{user?.lastName?.[0]}
          </div>
          <div className="hidden sm:block">
            <p className="text-xs font-medium text-ink leading-none">{user?.firstName} {user?.lastName}</p>
            <p className="text-[10px] text-text-muted font-mono mt-0.5">Admin</p>
          </div>
        </div>
      </div>
    </header>
  );
}
