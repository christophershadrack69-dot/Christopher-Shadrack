import { RefreshCw, WifiOff } from 'lucide-react';
import { ThemeToggleButton } from './ThemeToggleButton';
import type { ThemeMode } from '../types';

interface OfflineFallbackViewProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export function OfflineFallbackView({
  theme,
  onToggleTheme,
}: OfflineFallbackViewProps) {
  return (
    <div className="min-h-screen bg-[#F4F6F9] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col overflow-x-hidden">
      <header className="bg-[#0F213B] border-b border-[#1A3152] text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <span className="text-lg font-bold tracking-tight text-white font-display">
            Deskline
          </span>
          <ThemeToggleButton
            theme={theme}
            onToggle={onToggleTheme}
            tone="navy"
            compact
          />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <section className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-8 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-xl bg-[#0F213B] flex items-center justify-center">
            <WifiOff className="w-6 h-6 text-blue-400" />
          </div>

          <div className="space-y-2">
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              You are offline
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Deskline requires an active internet connection to load live tasks, client messages, and payment records. Your signed-in data is never stored in offline caches.
            </p>
          </div>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Try again</span>
          </button>
        </section>
      </main>
    </div>
  );
}
