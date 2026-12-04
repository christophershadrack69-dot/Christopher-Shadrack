import { Download, Share, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../lib/usePWAInstall';

interface InstallDesklinePromptProps {
  variant: 'banner' | 'sidebar';
  collapsed?: boolean;
  onCloseMobileDrawer?: () => void;
}

export function InstallDesklinePrompt({
  variant,
  collapsed = false,
  onCloseMobileDrawer,
}: InstallDesklinePromptProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  // Only show when installing is actually possible and not already in standalone mode
  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  if (variant === 'banner' && bannerDismissed) {
    return null;
  }

  const handleAction = async () => {
    if (isInstallable) {
      await install();
      onCloseMobileDrawer?.();
      return;
    }
    if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'banner' ? (
        <div className="bg-[#0B192C] text-slate-100 border-b border-[#1A3152]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/icon.svg"
                alt=""
                aria-hidden="true"
                className="w-6 h-6 rounded shrink-0"
              />
              <p className="text-xs sm:text-sm text-slate-200 truncate">
                <span className="font-semibold text-white">Install Deskline</span>
                <span className="hidden sm:inline text-slate-300">
                  {' '}
                  — Add the app to your home screen for quick access.
                </span>
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleAction}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>Install Deskline</span>
              </button>
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                aria-label="Dismiss install banner"
                className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-white/10 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="px-2.5 py-2 border-t border-[#162944] shrink-0">
          <button
            type="button"
            title="Install Deskline"
            onClick={handleAction}
            className={`w-full flex items-center ${
              collapsed ? 'lg:justify-center lg:px-2' : 'justify-between px-3'
            } justify-between gap-2 px-3 py-2 text-xs font-semibold text-white bg-blue-600/90 hover:bg-blue-600 rounded-md transition-colors`}
          >
            <span className="flex items-center gap-2 min-w-0">
              <Download className="w-4 h-4 shrink-0" />
              <span className={collapsed ? 'lg:hidden' : ''}>Install Deskline</span>
            </span>
          </button>
        </div>
      )}

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          className="fixed inset-0 z-50 bg-slate-950/65 flex items-end sm:items-center justify-center p-4"
        >
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#0F213B] flex items-center justify-center shrink-0">
                  <Smartphone className="w-4 h-4 text-blue-400" />
                </div>
                <h3
                  id="ios-install-title"
                  className="text-base font-bold text-slate-900 dark:text-slate-100"
                >
                  Install Deskline on iPhone
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close instructions"
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              <li className="flex items-start gap-2.5">
                <span className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400 mt-0.5">
                  1.
                </span>
                <span>
                  Open Deskline in <strong>Safari</strong> and tap the{' '}
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-900 dark:text-slate-100">
                    <Share className="w-3.5 h-3.5 inline text-blue-600 dark:text-blue-400" />
                    Share
                  </span>{' '}
                  button.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400 mt-0.5">
                  2.
                </span>
                <span>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400 mt-0.5">
                  3.
                </span>
                <span>
                  Tap <strong>Add</strong> in the top right to open Deskline as an app.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
