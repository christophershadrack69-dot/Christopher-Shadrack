import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Business, Task, TaskStatus, ThemeMode } from '../types';

interface TaskStatusChartProps {
  tasks: Task[];
  businesses: Business[];
  selectedBizId: string;
  theme?: ThemeMode;
  onSelectBizId: (bizId: string) => void;
  onDrillDownStatus: (status: TaskStatus) => void;
}

interface ChartDatum {
  status: TaskStatus;
  count: number;
  percentage: number;
  estimatedHours: number;
  color: string;
}

function getStatusMeta(isDark: boolean): { status: TaskStatus; color: string }[] {
  return [
    { status: 'To Do', color: isDark ? '#94A3B8' : '#64748B' },
    { status: 'In Progress', color: isDark ? '#3B82F6' : '#1D4ED8' },
    { status: 'Awaiting Feedback', color: isDark ? '#F59E0B' : '#D97706' },
    { status: 'Completed', color: isDark ? '#22C55E' : '#16A34A' },
    { status: 'Archive', color: isDark ? '#64748B' : '#94A3B8' },
  ];
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: ChartDatum }[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md px-3.5 py-2.5 shadow-sm text-xs">
      <div className="font-semibold text-slate-900 dark:text-slate-100">{item.status}</div>
      <div className="mt-1 space-y-0.5 text-slate-600 dark:text-slate-400 font-mono tabular-nums">
        <div>
          {item.count} {item.count === 1 ? 'task' : 'tasks'} ({item.percentage}%)
        </div>
        <div>{item.estimatedHours}h estimated</div>
      </div>
    </div>
  );
}

export function TaskStatusChart({
  tasks,
  businesses,
  selectedBizId,
  theme = 'light',
  onSelectBizId,
  onDrillDownStatus,
}: TaskStatusChartProps) {
  const isDark = theme === 'dark';

  const scopedTasks = useMemo(() => {
    if (selectedBizId === 'all') return tasks;
    return tasks.filter((t) => t.businessId === selectedBizId);
  }, [tasks, selectedBizId]);

  const data: ChartDatum[] = useMemo(() => {
    const total = scopedTasks.length;
    return getStatusMeta(isDark).map(({ status, color }) => {
      const matching = scopedTasks.filter((t) => t.status === status);
      const count = matching.length;
      const estimatedHours =
        Math.round(
          matching.reduce((sum, t) => sum + (t.estimatedHours || 0), 0) * 10
        ) / 10;
      const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
      return { status, count, percentage, estimatedHours, color };
    });
  }, [scopedTasks, isDark]);

  const bottleneck = useMemo(() => {
    const openStages = data.filter(
      (d) => d.status !== 'Completed' && d.status !== 'Archive' && d.count > 0
    );
    if (openStages.length === 0) return null;
    return openStages.reduce((max, curr) =>
      curr.count > max.count ? curr : max
    );
  }, [data]);

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Task Distribution & Bottlenecks
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Click any status bar to inspect tasks in that stage
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <select
            value={selectedBizId}
            onChange={(e) => onSelectBizId(e.target.value)}
            aria-label="Filter chart by client business"
            className="text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">All Businesses ({tasks.length})</option>
            {businesses.map((biz) => (
              <option key={biz.id} value={biz.id}>
                {biz.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {scopedTasks.length === 0 ? (
        <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          No tasks recorded for this selection yet.
        </div>
      ) : (
        <div className="p-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data}
                  margin={{ top: 8, right: 16, left: -12, bottom: 4 }}
                  barCategoryGap="24%"
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke={isDark ? '#1E293B' : '#E2E8F0'}
                  />
                  <XAxis
                    dataKey="status"
                    tick={{ fontSize: 12, fill: isDark ? '#94A3B8' : '#475569' }}
                    axisLine={{ stroke: isDark ? '#334155' : '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: isDark ? '#94A3B8' : '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={<CustomTooltip />}
                    cursor={{
                      fill: isDark
                        ? 'rgba(30, 41, 59, 0.65)'
                        : 'rgba(241, 245, 249, 0.7)',
                    }}
                  />
                  <Bar
                    dataKey="count"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={64}
                    className="cursor-pointer"
                    onClick={(entry) => {
                      const datum = entry as unknown as ChartDatum | undefined;
                      if (datum?.status) {
                        onDrillDownStatus(datum.status);
                      }
                    }}
                  >
                    {data.map((entry) => (
                      <Cell key={entry.status} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 pt-4 lg:pt-0 lg:pl-6 space-y-3">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Stage Breakdown
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.map((item) => (
                  <button
                    key={item.status}
                    type="button"
                    onClick={() => onDrillDownStatus(item.status)}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded px-1.5 -mx-1.5 transition-colors"
                  >
                    <span className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span>{item.status}</span>
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {item.count}{' '}
                      <span className="text-slate-500 dark:text-slate-400">({item.percentage}%)</span>
                    </span>
                  </button>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                {bottleneck ? (
                  <div className="flex items-center justify-between gap-2">
                    <span>
                      Top active stage:{' '}
                      <strong className="text-slate-900 dark:text-slate-100">{bottleneck.status}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => onDrillDownStatus(bottleneck.status)}
                      className="font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                    >
                      Inspect
                    </button>
                  </div>
                ) : (
                  <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                    All active tasks are completed.
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
