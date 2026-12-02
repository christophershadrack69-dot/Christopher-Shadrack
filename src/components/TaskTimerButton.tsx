import { Play, Square } from 'lucide-react';

export interface ActiveTaskTimer {
  taskId: string;
  taskTitle: string;
  businessId: string;
  businessName: string;
  startedAtMs: number;
}

export function formatElapsedClock(elapsedMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(elapsedMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((unit) => String(unit).padStart(2, '0'))
    .join(':');
}

interface TaskTimerButtonProps {
  isRunning: boolean;
  isSaving?: boolean;
  elapsedMs: number;
  taskTitle: string;
  onStart: () => void;
  onStop: () => void;
}

export function TaskTimerButton({
  isRunning,
  isSaving = false,
  elapsedMs,
  taskTitle,
  onStart,
  onStop,
}: TaskTimerButtonProps) {
  if (isRunning) {
    return (
      <button
        type="button"
        disabled={isSaving}
        onClick={onStop}
        aria-label={`Stop timer for ${taskTitle}`}
        className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
      >
        <Square className="w-3 h-3 fill-current shrink-0" />
        <span className="font-mono tabular-nums">{formatElapsedClock(elapsedMs)}</span>
        <span>Stop</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      disabled={isSaving}
      onClick={onStart}
      aria-label={`Start timer for ${taskTitle}`}
      className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-blue-700 dark:hover:text-blue-400 rounded transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
    >
      <Play className="w-3 h-3 fill-current shrink-0" />
      <span>Timer</span>
    </button>
  );
}
