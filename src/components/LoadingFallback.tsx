interface LoadingFallbackProps {
  label?: string;
  variant?: 'page' | 'section' | 'chart' | 'modal';
}

export function LoadingFallback({
  label = 'Loading...',
  variant = 'section',
}: LoadingFallbackProps) {
  if (variant === 'page') {
    return (
      <div className="min-h-screen bg-[#F4F6F9] dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-600 dark:text-slate-300">
          <span
            aria-hidden="true"
            className="w-4 h-4 rounded-full border-2 border-blue-600 border-t-transparent animate-spin"
          />
          <span>{label}</span>
        </div>
      </div>
    );
  }

  if (variant === 'chart') {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] min-h-[280px] flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <span
            aria-hidden="true"
            className="w-4 h-4 rounded-full border-2 border-blue-600 border-t-transparent animate-spin"
          />
          <span>{label}</span>
        </div>
      </div>
    );
  }

  if (variant === 'modal') {
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/40 dark:bg-slate-950/70 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-5 py-4 shadow-lg flex items-center gap-3 text-xs font-medium text-slate-600 dark:text-slate-300">
          <span
            aria-hidden="true"
            className="w-4 h-4 rounded-full border-2 border-blue-600 border-t-transparent animate-spin"
          />
          <span>{label}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg p-10 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex items-center justify-center">
      <div className="flex items-center gap-2.5 text-sm font-medium text-slate-500 dark:text-slate-400">
        <span
          aria-hidden="true"
          className="w-4 h-4 rounded-full border-2 border-blue-600 border-t-transparent animate-spin"
        />
        <span>{label}</span>
      </div>
    </div>
  );
}
