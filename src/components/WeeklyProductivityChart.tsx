import { useMemo } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  calculateBusinessWeeklyProductivity,
  type BusinessProductivityPoint,
} from '../lib/productivity';
import type { Business, Task, ThemeMode, TimeEntry } from '../types';

interface WeeklyProductivityChartProps {
  businesses: Business[];
  tasks: Task[];
  timeEntries: TimeEntry[];
  highlightedBusinessId?: string;
  theme?: ThemeMode;
  onSelectBusiness: (businessId: string) => void;
}

function formatDeltaHours(delta: number): string {
  const sign = delta > 0 ? '+' : delta < 0 ? '-' : '';
  return `${sign}${Math.abs(delta).toFixed(delta % 1 === 0 ? 1 : 2)}h`;
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: BusinessProductivityPoint }[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  const deltaText = formatDeltaHours(item.deltaHours);
  const pctText =
    item.deltaPct !== null
      ? ` (${item.deltaPct > 0 ? '+' : ''}${item.deltaPct}%)`
      : '';

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md px-3.5 py-2.5 shadow-sm text-xs">
      <div className="font-semibold text-slate-900 dark:text-slate-100">{item.businessName}</div>
      <div className="mt-1.5 space-y-1 font-mono tabular-nums">
        <div className="flex items-center justify-between gap-4 text-blue-700 dark:text-blue-400">
          <span>This Week</span>
          <span className="font-semibold">{item.thisWeekHours}h</span>
        </div>
        <div className="flex items-center justify-between gap-4 text-slate-600 dark:text-slate-400">
          <span>Previous Week</span>
          <span className="font-semibold">{item.previousWeekHours}h</span>
        </div>
        <div className="pt-1 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4 text-slate-700 dark:text-slate-300">
          <span>Change</span>
          <span
            className={`font-semibold ${
              item.deltaHours > 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : item.deltaHours < 0
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {deltaText}
            {pctText}
          </span>
        </div>
      </div>
    </div>
  );
}

export function WeeklyProductivityChart({
  businesses,
  tasks,
  timeEntries,
  highlightedBusinessId,
  theme = 'light',
  onSelectBusiness,
}: WeeklyProductivityChartProps) {
  const isDark = theme === 'dark';
  const {
    window: weekWindow,
    series,
    totalThisWeek,
    totalPrevWeek,
    totalDelta,
    totalDeltaPct,
  } = useMemo(
    () => calculateBusinessWeeklyProductivity(businesses, tasks, timeEntries),
    [businesses, tasks, timeEntries]
  );

  const hasAnyHours = useMemo(
    () => series.some((s) => s.thisWeekHours > 0 || s.previousWeekHours > 0),
    [series]
  );

  const netLabel =
    totalDelta > 0
      ? `Up ${formatDeltaHours(totalDelta)} vs. last week`
      : totalDelta < 0
        ? `Down ${formatDeltaHours(totalDelta)} vs. last week`
        : 'Even with last week';

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Weekly Productivity
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Hours logged this week ({weekWindow.thisWeekLabel}) vs. previous week (
            {weekWindow.prevWeekLabel}) by business
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs shrink-0">
          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
            <span
              className="w-4 h-0.5 bg-blue-700 dark:bg-blue-400 inline-block"
              aria-hidden="true"
            />
            <span>This Week:</span>
            <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
              {totalThisWeek}h
            </span>
          </div>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
            ·
          </span>
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
            <span
              className="w-4 border-t-2 border-dashed border-slate-500 inline-block"
              aria-hidden="true"
            />
            <span>Previous Week:</span>
            <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
              {totalPrevWeek}h
            </span>
          </div>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
            ·
          </span>
          <span
            className={`font-mono tabular-nums font-semibold ${
              totalDelta > 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : totalDelta < 0
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {formatDeltaHours(totalDelta)}
            {totalDeltaPct !== null
              ? ` (${totalDeltaPct > 0 ? '+' : ''}${totalDeltaPct}%)`
              : ''}
          </span>
        </div>
      </div>

      {!hasAnyHours ? (
        <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          No logged hours recorded for this week or last week yet. Start a live task
          timer or log hours on a task to populate the weekly trend.
        </div>
      ) : (
        <div className="p-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={series}
                  margin={{ top: 10, right: 20, left: -12, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke={isDark ? '#1E293B' : '#E2E8F0'}
                  />
                  <XAxis
                    dataKey="shortName"
                    tick={{ fontSize: 12, fill: isDark ? '#94A3B8' : '#475569' }}
                    axisLine={{ stroke: isDark ? '#334155' : '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: isDark ? '#94A3B8' : '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    unit="h"
                  />
                  <Tooltip
                    content={<CustomTooltip />}
                    cursor={{
                      stroke: isDark ? '#475569' : '#CBD5E1',
                      strokeDasharray: '3 3',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="previousWeekHours"
                    name="Previous Week"
                    stroke={isDark ? '#94A3B8' : '#64748B'}
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    dot={{
                      r: 3.5,
                      fill: isDark ? '#0F172A' : '#FFFFFF',
                      stroke: isDark ? '#94A3B8' : '#64748B',
                      strokeWidth: 2,
                    }}
                    activeDot={{
                      r: 5,
                      fill: isDark ? '#94A3B8' : '#64748B',
                      stroke: isDark ? '#0F172A' : '#FFFFFF',
                      strokeWidth: 2,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="thisWeekHours"
                    name="This Week"
                    stroke={isDark ? '#60A5FA' : '#1D4ED8'}
                    strokeWidth={2.5}
                    dot={{
                      r: 4,
                      fill: isDark ? '#60A5FA' : '#1D4ED8',
                      stroke: isDark ? '#0F172A' : '#FFFFFF',
                      strokeWidth: 1.5,
                    }}
                    activeDot={{
                      r: 6,
                      fill: isDark ? '#60A5FA' : '#1D4ED8',
                      stroke: isDark ? '#0F172A' : '#FFFFFF',
                      strokeWidth: 2,
                    }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 pt-4 lg:pt-0 lg:pl-6 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
                <span>Business Comparison</span>
                <span className="font-normal">This / Prev</span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-48 overflow-y-auto pr-1">
                {series.map((item) => {
                  const isHighlighted =
                    highlightedBusinessId &&
                    highlightedBusinessId !== 'all' &&
                    highlightedBusinessId === item.businessId;

                  return (
                    <button
                      key={item.businessId}
                      type="button"
                      onClick={() => onSelectBusiness(item.businessId)}
                      className={`w-full py-2.5 flex items-center justify-between gap-3 text-left rounded px-1.5 -mx-1.5 transition-colors ${
                        isHighlighted
                          ? 'bg-blue-50/70 dark:bg-blue-950/50 hover:bg-blue-50 dark:hover:bg-blue-950/70'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                          {item.businessName}
                        </div>
                        <div
                          className={`text-[11px] font-mono tabular-nums ${
                            item.deltaHours > 0
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : item.deltaHours < 0
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {formatDeltaHours(item.deltaHours)}
                          {item.deltaPct !== null
                            ? ` (${item.deltaPct > 0 ? '+' : ''}${item.deltaPct}%)`
                            : ''}
                        </div>
                      </div>
                      <div className="text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 shrink-0 text-right">
                        <span className="font-semibold text-blue-700 dark:text-blue-400">
                          {item.thisWeekHours}h
                        </span>
                        <span className="text-slate-400 dark:text-slate-600 mx-1">/</span>
                        <span className="text-slate-600 dark:text-slate-400">
                          {item.previousWeekHours}h
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 flex items-center justify-between gap-2">
                <span>{netLabel}</span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {series.length} {series.length === 1 ? 'business' : 'businesses'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
