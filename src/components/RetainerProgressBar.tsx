import { AlertTriangle } from 'lucide-react';

export interface RetainerUsageMetrics {
  logged: number;
  retainer: number;
  ratio: number;
  percent: number;
  clampedPercent: number;
  isNearLimit: boolean; // hoursLoggedMonthly > 90% of retainerHoursMonthly
  isExceeded: boolean; // hoursLoggedMonthly > 100% of retainerHoursMonthly
  remainingHours: number;
  overageHours: number;
}

export function getRetainerUsage(
  hoursLoggedMonthly: number,
  retainerHoursMonthly: number
): RetainerUsageMetrics {
  const logged = Number.isFinite(hoursLoggedMonthly) ? Math.max(0, hoursLoggedMonthly) : 0;
  const retainer = Number.isFinite(retainerHoursMonthly) ? Math.max(0, retainerHoursMonthly) : 0;
  const ratio = retainer > 0 ? logged / retainer : 0;
  const percent = retainer > 0 ? Math.round(ratio * 100) : 0;
  const clampedPercent = Math.min(100, Math.max(0, Math.round(ratio * 1000) / 10));
  const isNearLimit = retainer > 0 && logged > retainer * 0.9;
  const isExceeded = retainer > 0 && logged > retainer;
  const remainingHours = Math.max(0, Math.round((retainer - logged) * 100) / 100);
  const overageHours = Math.max(0, Math.round((logged - retainer) * 100) / 100);

  return {
    logged,
    retainer,
    ratio,
    percent,
    clampedPercent,
    isNearLimit,
    isExceeded,
    remainingHours,
    overageHours,
  };
}

interface RetainerProgressBarProps {
  businessName: string;
  hoursLoggedMonthly: number;
  retainerHoursMonthly: number;
  variant?: 'compact' | 'detailed';
}

export function RetainerProgressBar({
  businessName,
  hoursLoggedMonthly,
  retainerHoursMonthly,
  variant = 'compact',
}: RetainerProgressBarProps) {
  const usage = getRetainerUsage(hoursLoggedMonthly, retainerHoursMonthly);

  const trackClass = usage.isExceeded
    ? 'bg-red-100 dark:bg-red-950/60'
    : usage.isNearLimit
      ? 'bg-amber-100 dark:bg-amber-950/60'
      : 'bg-slate-100 dark:bg-slate-800';

  const fillClass = usage.isExceeded
    ? 'bg-red-600 dark:bg-red-500'
    : usage.isNearLimit
      ? 'bg-amber-600 dark:bg-amber-500'
      : 'bg-blue-700 dark:bg-blue-500';

  if (variant === 'compact') {
    return (
      <div className="mt-2.5 max-w-md space-y-1.5">
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
            {usage.logged} / {usage.retainer}h monthly ({usage.percent}%)
          </span>
          {usage.isNearLimit && (
            <span
              className={`inline-flex items-center gap-1 font-medium whitespace-nowrap ${
                usage.isExceeded
                  ? 'text-red-700 dark:text-red-400'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>
                {usage.isExceeded
                  ? `Over retainer (+${usage.overageHours}h)`
                  : 'Exceeds 90% retainer'}
              </span>
            </span>
          )}
        </div>
        <div
          role="progressbar"
          aria-label={`Monthly retainer usage for ${businessName}`}
          aria-valuenow={Math.min(usage.percent, 100)}
          aria-valuemin={0}
          aria-valuemax={100}
          className={`h-2 w-full rounded-sm overflow-hidden ${trackClass}`}
        >
          <div
            className={`h-full transition-all duration-200 ${fillClass}`}
            style={{ width: `${usage.clampedPercent}%` }}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`mt-5 rounded-md border px-4 py-3.5 ${
        usage.isExceeded
          ? 'border-red-200 dark:border-red-900/60 bg-red-50/45 dark:bg-red-950/25'
          : usage.isNearLimit
            ? 'border-amber-200 dark:border-amber-900/60 bg-amber-50/45 dark:bg-amber-950/25'
            : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            Monthly Retainer Capacity
          </span>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
            ·
          </span>
          <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
            {usage.logged} / {usage.retainer}h logged ({usage.percent}%)
          </span>
        </div>

        {usage.isNearLimit ? (
          <div
            className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap ${
              usage.isExceeded
                ? 'text-red-700 dark:text-red-400'
                : 'text-amber-800 dark:text-amber-400'
            }`}
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {usage.isExceeded
                ? `Warning: Retainer exceeded by ${usage.overageHours}h`
                : `Warning: ${usage.percent}% of monthly retainer used (${usage.remainingHours}h left)`}
            </span>
          </div>
        ) : (
          <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {usage.remainingHours}h remaining
          </span>
        )}
      </div>

      <div
        role="progressbar"
        aria-label={`Monthly retainer progress for ${businessName}`}
        aria-valuenow={Math.min(usage.percent, 100)}
        aria-valuemin={0}
        aria-valuemax={100}
        className={`mt-2.5 h-2.5 w-full rounded-sm overflow-hidden ${trackClass}`}
      >
        <div
          className={`h-full transition-all duration-200 ${fillClass}`}
          style={{ width: `${usage.clampedPercent}%` }}
        />
      </div>
    </div>
  );
}
