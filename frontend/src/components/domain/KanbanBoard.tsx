/**
 * KanbanBoard — Generic, type-safe Kanban column layout.
 *
 * Design principle: click-to-act, NOT drag-and-drop.
 * Each column shows the one valid next action available from that status.
 * This preserves the atomic business logic in the state machine — a drag
 * from CONFIRMED → RETURNED would skip pickup confirmation and return
 * inspection entirely, silently corrupting the data model.
 *
 * @example
 * <KanbanBoard
 *   columns={[
 *     { key: 'DRAFT', label: 'Draft', items: draftItems },
 *     { key: 'SENT',  label: 'Sent',  items: sentItems  },
 *   ]}
 *   renderCard={(item) => <MyCard item={item} />}
 *   isLoading={loading}
 * />
 */

import React from 'react';
import { Loader2 } from 'lucide-react';

export interface KanbanColumn<T> {
  key: string;
  label: string;
  items: T[];
  accent?: 'teal' | 'amber' | 'rust' | 'violet' | 'default';
}

export interface KanbanBoardProps<T> {
  columns: KanbanColumn<T>[];
  renderCard: (item: T) => React.ReactNode;
  isLoading?: boolean;
}

const ACCENT_CLASSES: Record<string, string> = {
  teal:    'border-teal/30 text-teal',
  amber:   'border-amber/30 text-amber',
  rust:    'border-rust/30 text-rust',
  violet:  'border-violet/30 text-violet',
  default: 'border-border text-muted-foreground',
};

export function KanbanBoard<T extends { id: string }>({
  columns,
  renderCard,
  isLoading,
}: KanbanBoardProps<T>): React.ReactElement {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground">
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
        <span className="text-sm">Loading board…</span>
      </div>
    );
  }

  return (
    <div
      className="grid gap-4 overflow-x-auto pb-2"
      style={{
        gridTemplateColumns: `repeat(${columns.length}, minmax(240px, 1fr))`,
      }}
    >
      {columns.map((col) => {
        const accentClass = ACCENT_CLASSES[col.accent ?? 'default'];

        return (
          <div key={col.key} className="flex flex-col min-h-[400px]">
            {/* Column header */}
            <div className={`flex items-center justify-between pb-2 mb-3 border-b ${accentClass}`}>
              <span className="text-xs font-semibold uppercase tracking-wider">
                {col.label}
              </span>
              <span className={`font-mono text-xs font-bold px-1.5 py-0.5 rounded bg-ink/5 ${accentClass}`}>
                {col.items.length}
              </span>
            </div>

            {/* Cards */}
            <div className="flex flex-col gap-3 flex-1">
              {col.items.length === 0 ? (
                <div className="border border-dashed border-border rounded-sm p-4 text-center">
                  <p className="text-xs text-muted-foreground">No items</p>
                </div>
              ) : (
                col.items.map((item) => (
                  <div
                    key={item.id}
                    className="surface border border-border hover:border-foreground/20 transition-colors"
                  >
                    {renderCard(item)}
                  </div>
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
