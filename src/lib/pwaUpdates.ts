import { useCallback, useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

let initialized = false;
let needRefreshState = false;
let pendingReloadAfterWriting = false;
let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((cb) => cb());
}

/**
 * Checks whether the user is actively writing a message, editing a form field,
 * or has an open form modal/composer with unsaved input so we never discard user work.
 */
export function isFormOrMessageBeingWritten(): boolean {
  if (typeof document === 'undefined') return false;

  // 1. Check if focus is currently inside any editable field (input, textarea, select, contenteditable)
  const active = document.activeElement;
  if (active instanceof HTMLElement) {
    if (active.isContentEditable) return true;
    if (active instanceof HTMLTextAreaElement || active instanceof HTMLSelectElement) {
      return true;
    }
    if (active instanceof HTMLInputElement) {
      const nonTextTypes = new Set([
        'button',
        'submit',
        'reset',
        'checkbox',
        'radio',
        'file',
        'hidden',
        'image',
      ]);
      if (!nonTextTypes.has(active.type.toLowerCase())) {
        return true;
      }
    }
  }

  // 2. Check if any visible textarea (e.g. message composer, task notes, email draft) has unsaved text
  const textareas = document.querySelectorAll('textarea');
  for (const ta of textareas) {
    if (ta.offsetParent !== null && ta.value.trim().length > 0) {
      return true;
    }
  }

  // 3. Check if any open modal/dialog currently contains a form
  const modalForms = document.querySelectorAll('[role="dialog"] form, .fixed.inset-0 form');
  if (modalForms.length > 0) {
    return true;
  }

  // 4. Check if any non-search <form> text/email/password/url/tel/number input currently has unsaved text
  const formInputs = document.querySelectorAll('form input');
  const ignorableTypes = new Set([
    'button',
    'submit',
    'reset',
    'checkbox',
    'radio',
    'file',
    'hidden',
    'image',
    'search',
  ]);
  for (const el of formInputs) {
    if (!(el instanceof HTMLInputElement)) continue;
    if (el.offsetParent === null) continue;
    if (ignorableTypes.has(el.type.toLowerCase())) continue;
    if (el.value.trim().length > 0) {
      return true;
    }
  }

  return false;
}

function trySafeReload() {
  if (typeof window === 'undefined') return;
  if (isFormOrMessageBeingWritten()) {
    pendingReloadAfterWriting = true;
    notifyListeners();
    return;
  }
  pendingReloadAfterWriting = false;
  window.location.reload();
}

export function initPwaUpdateRegistration(): void {
  if (initialized || typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }
  initialized = true;

  updateSWFn = registerSW({
    immediate: true,
    onNeedRefresh() {
      needRefreshState = true;
      notifyListeners();
    },
    onNeedReload() {
      // Never automatically reload while a form or message is being written
      trySafeReload();
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;

      const checkForUpdates = () => {
        if (navigator.onLine) {
          void registration.update().catch(() => {
            // Ignore background update check network errors
          });
        }
      };

      // Check for updates when returning to the app from home screen or background
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          checkForUpdates();
        }
      });

      window.setInterval(checkForUpdates, 30 * 60 * 1000);
    },
    onRegisterError(error) {
      console.warn('Deskline service worker registration failed:', error);
    },
  });
}

export function usePWAUpdate() {
  const [, setTick] = useState(0);
  const [isWriting, setIsWriting] = useState(() => isFormOrMessageBeingWritten());

  useEffect(() => {
    const notify = () => setTick((n) => n + 1);
    listeners.add(notify);

    let rafId = 0;
    const syncWritingState = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        const writingNow = isFormOrMessageBeingWritten();
        setIsWriting(writingNow);
      });
    };

    document.addEventListener('input', syncWritingState, true);
    document.addEventListener('change', syncWritingState, true);
    document.addEventListener('focusin', syncWritingState, true);
    document.addEventListener('focusout', syncWritingState, true);

    const observer = new MutationObserver(syncWritingState);
    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }

    return () => {
      listeners.delete(notify);
      if (rafId) window.cancelAnimationFrame(rafId);
      document.removeEventListener('input', syncWritingState, true);
      document.removeEventListener('change', syncWritingState, true);
      document.removeEventListener('focusin', syncWritingState, true);
      document.removeEventListener('focusout', syncWritingState, true);
      observer.disconnect();
    };
  }, []);

  const applyUpdate = useCallback(async () => {
    // Guard: never refresh while user is actively writing a form or message
    if (isFormOrMessageBeingWritten()) {
      setIsWriting(true);
      return false;
    }
    if (!updateSWFn) {
      window.location.reload();
      return true;
    }
    await updateSWFn(true);
    return true;
  }, []);

  return {
    needRefresh: needRefreshState,
    isWriting,
    pendingReloadAfterWriting,
    applyUpdate,
  };
}
