'use client';

import { useState, useMemo, Suspense } from 'react';
import {
  ChevronLeft, ChevronRight, Truck, RotateCcw, AlertTriangle, X,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/domain/Modal';
import { useApi } from '@/hooks/useApi';
import { apiRequest } from '@/lib/api';

// ── Types ─────────────────────────────────────────────────────────────────────

interface SchedulePickup {
  id: string;
  orderNo: string;
  customerName: string;
  productName: string;
  scheduledDate: string;
  status: string;
}

interface ScheduleReturn {
  id: string;
  orderNo: string;
  customerName: string;
  productName: string;
  scheduledDate: string;
  status: string;
  isLate: boolean;
}

interface ScheduleResult {
  pickups: SchedulePickup[];
  returns: ScheduleReturn[];
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatMonth(year: number, month: number) {
  return `${year}-${String(month).padStart(2, '0')}`;
}

function daysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate(); // month is 1-based
}

function firstDayOfWeek(year: number, month: number) {
  return new Date(year, month - 1, 1).getDay(); // 0=Sunday
}

function isoDate(iso: string) {
  return iso.slice(0, 10); // "2026-08-15"
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// ── Day Detail Modal ──────────────────────────────────────────────────────────

function DayDetailModal({
  date,
  pickups,
  returns,
  open,
  onClose,
}: {
  date: string;
  pickups: SchedulePickup[];
  returns: ScheduleReturn[];
  open: boolean;
  onClose: () => void;
}) {
  const label = new Date(date + 'T00:00:00').toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  return (
    <Modal open={open} onOpenChange={onClose} title={label} hideFooter>
      <div className="space-y-5">
        {pickups.length > 0 && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald mb-2 flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5" /> Pickups ({pickups.length})
            </p>
            <div className="space-y-2">
              {pickups.map((p) => (
                <div key={p.id} className="surface p-3 border border-emerald/20">
                  <div className="flex justify-between items-start">
                    <span className="font-mono text-xs font-semibold">{p.orderNo}</span>
                    <span className="text-[10px] text-muted-foreground">{p.status}</span>
                  </div>
                  <p className="text-sm font-medium mt-1">{p.customerName}</p>
                  <p className="text-xs text-muted-foreground">{p.productName}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {returns.length > 0 && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-violet mb-2 flex items-center gap-1.5">
              <RotateCcw className="w-3.5 h-3.5" /> Returns ({returns.length})
            </p>
            <div className="space-y-2">
              {returns.map((r) => (
                <div key={r.id} className={`surface p-3 border ${r.isLate ? 'border-crimson/30' : 'border-violet/20'}`}>
                  <div className="flex justify-between items-start">
                    <span className="font-mono text-xs font-semibold">{r.orderNo}</span>
                    {r.isLate && (
                      <span className="text-[10px] text-crimson font-medium flex items-center gap-0.5">
                        <AlertTriangle className="w-2.5 h-2.5" /> LATE
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-medium mt-1">{r.customerName}</p>
                  <p className="text-xs text-muted-foreground">{r.productName}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {pickups.length === 0 && returns.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">Nothing scheduled on this day.</p>
        )}
      </div>
    </Modal>
  );
}

// ── Calendar Grid ─────────────────────────────────────────────────────────────

function CalendarGrid() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1); // 1-based
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const monthKey = formatMonth(year, month);

  const { data: schedule, loading, error } = useApi(
    () => apiRequest<{ data: ScheduleResult }>(`/schedule?month=${monthKey}`).then((r) => r.data),
    [monthKey],
  );

  // Group by date string "YYYY-MM-DD"
  const pickupsByDay = useMemo(() => {
    const map: Record<string, SchedulePickup[]> = {};
    (schedule?.pickups ?? []).forEach((p) => {
      const d = isoDate(p.scheduledDate);
      (map[d] ??= []).push(p);
    });
    return map;
  }, [schedule]);

  const returnsByDay = useMemo(() => {
    const map: Record<string, ScheduleReturn[]> = {};
    (schedule?.returns ?? []).forEach((r) => {
      const d = isoDate(r.scheduledDate);
      (map[d] ??= []).push(r);
    });
    return map;
  }, [schedule]);

  function prevMonth() {
    if (month === 1) { setYear((y) => y - 1); setMonth(12); }
    else setMonth((m) => m - 1);
  }
  function nextMonth() {
    if (month === 12) { setYear((y) => y + 1); setMonth(1); }
    else setMonth((m) => m + 1);
  }

  const totalDays = daysInMonth(year, month);
  const startDay = firstDayOfWeek(year, month); // 0-based offset
  const cells: (number | null)[] = [
    ...Array(startDay).fill(null),
    ...Array.from({ length: totalDays }, (_, i) => i + 1),
  ];

  const todayStr = today.toISOString().slice(0, 10);

  const selectedPickups = selectedDay ? (pickupsByDay[selectedDay] ?? []) : [];
  const selectedReturns = selectedDay ? (returnsByDay[selectedDay] ?? []) : [];

  return (
    <div className="space-y-4">
      {/* Month navigation */}
      <div className="flex items-center justify-between gap-4">
        <Button variant="outline" size="sm" onClick={prevMonth}>
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <h2 className="font-display font-semibold text-lg">
          {MONTH_NAMES[month - 1]} {year}
        </h2>
        <Button variant="outline" size="sm" onClick={nextMonth}>
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald inline-block" />
          Pickups
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-violet inline-block" />
          Returns
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-crimson inline-block" />
          Late return
        </span>
      </div>

      {/* Error */}
      {error && (
        <div className="p-3 border border-crimson/20 bg-crimson/5 text-sm text-crimson flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading calendar…
        </div>
      )}

      {/* Grid */}
      {!loading && (
        <div className="border border-border">
          {/* Day header */}
          <div className="grid grid-cols-7 border-b border-border">
            {DAY_NAMES.map((d) => (
              <div key={d} className="text-center text-xs font-medium text-muted-foreground py-2">
                {d}
              </div>
            ))}
          </div>

          {/* Cells */}
          <div className="grid grid-cols-7">
            {cells.map((day, idx) => {
              if (!day) {
                return <div key={`empty-${idx}`} className="border-r border-b border-border min-h-[80px] bg-muted/20" />;
              }

              const dateStr = `${monthKey}-${String(day).padStart(2, '0')}`;
              const dayPickups = pickupsByDay[dateStr] ?? [];
              const dayReturns = returnsByDay[dateStr] ?? [];
              const hasLate = dayReturns.some((r) => r.isLate);
              const isToday = dateStr === todayStr;
              const hasEvents = dayPickups.length > 0 || dayReturns.length > 0;

              return (
                <div
                  key={dateStr}
                  onClick={() => hasEvents && setSelectedDay(dateStr)}
                  className={`border-r border-b border-border min-h-[80px] p-1.5 flex flex-col gap-1 transition-colors
                    ${hasEvents ? 'cursor-pointer hover:bg-ink/5' : ''}
                    ${isToday ? 'bg-ink/5' : ''}
                  `}
                >
                  {/* Day number */}
                  <div className={`text-xs font-mono font-bold ${isToday ? 'text-emerald' : 'text-foreground'} w-fit`}>
                    {day}
                    {isToday && (
                      <span className="ml-1 text-[9px] font-normal text-emerald">TODAY</span>
                    )}
                  </div>

                  {/* Pills */}
                  {dayPickups.length > 0 && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 bg-emerald/15 text-emerald rounded-full w-fit flex items-center gap-0.5">
                      <Truck className="w-2.5 h-2.5" />
                      {dayPickups.length}
                    </span>
                  )}
                  {dayReturns.length > 0 && (
                    <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full w-fit flex items-center gap-0.5
                      ${hasLate ? 'bg-crimson/15 text-crimson' : 'bg-violet/15 text-violet'}
                    `}>
                      <RotateCcw className="w-2.5 h-2.5" />
                      {dayReturns.length}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Day detail modal */}
      {selectedDay && (
        <DayDetailModal
          date={selectedDay}
          pickups={selectedPickups}
          returns={selectedReturns}
          open={!!selectedDay}
          onClose={() => setSelectedDay(null)}
        />
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function SchedulePage() {
  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight flex items-center gap-2">
          <Truck className="w-6 h-6 text-emerald" />
          Rental Schedule
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Monthly calendar view of all scheduled pickups and returns.
        </p>
      </div>

      <Suspense fallback={
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-8">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading…
        </div>
      }>
        <CalendarGrid />
      </Suspense>
    </div>
  );
}
