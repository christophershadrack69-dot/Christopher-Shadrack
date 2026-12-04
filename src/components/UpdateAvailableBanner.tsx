import { RefreshCw, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAUpdate } from '../lib/pwaUpdates';

export function UpdateAvailableBanner() {
  const { needRefresh, isWriting, applyUpdate } = usePWAUpdate();
  const [dismissed, setDismissed] = useState(false);
  const [blockedNotice, setBlockedNotice] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  if (!needRefresh || dismissed) {
    return null;
  }

  const handleRefresh = async () => {
    if (refreshing) return;
    if (isWriting) {
      setBlockedNotice(true);
      return;
    }
    setBlockedNotice(false);
    setRefreshing(true);
    const applied = await applyUpdate();
    if (!applied) {
      setRefreshing(false);
      setBlockedNotice(true);
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 sm:bottom-5 left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-1.5rem)] max-w-md"
    >
      <div className="bg-[#0F213B] text-white border border-[#1E3A63] rounded-lg shadow-xl px-4 py-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => void handleRefresh()}
          disabled={refreshing}
          className="flex items-center gap-2.5 text-left min-w-0 flex-1 disabled:opacity-70"
        >
          <span className="w-8 h-8 rounded-md bg-blue-600 flex items-center justify-center shrink-0">
            <RefreshCw
              className={`w-4 h-4 text-white ${refreshing ? 'animate-spin' : ''}`}
            />
          </span>
          <span className="min-w-0">
            <span className="block text-xs sm:text-sm font-semibold text-white">
              {refreshing ? 'Updating Deskline...' : 'Update available, tap to refresh'}
            </span>
            {isWriting && (blockedNotice || needRefresh) && (
              <span className="block text-[11px] text-blue-200 leading-snug mt-0.5">
                {blockedNotice
                  ? 'Finish or close your active form or message before refreshing.'
                  : 'Waiting while you finish writing.'}
              </span>
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss update banner"
          className="p-1.5 text-slate-300 hover:text-white rounded hover:bg-white/10 transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
