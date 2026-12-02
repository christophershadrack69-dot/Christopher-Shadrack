import { Check, Mail, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getDefaultAutomationSettings } from '../lib/notifications';
import type { AutomationRuleSettings } from '../types';

interface AutomationSettingsViewProps {
  ownerId: string;
  userDisplayName: string;
  settings: AutomationRuleSettings | null;
  onSave: (data: Omit<AutomationRuleSettings, 'createdAt' | 'updatedAt'>) => Promise<void>;
}

export function AutomationSettingsView({
  ownerId,
  userDisplayName,
  settings,
  onSave,
}: AutomationSettingsViewProps) {
  const defaults = getDefaultAutomationSettings(ownerId, userDisplayName);

  const [senderName, setSenderName] = useState(settings?.senderName ?? defaults.senderName);
  const [notifyOnInProgress, setNotifyOnInProgress] = useState(
    settings?.notifyOnInProgress ?? defaults.notifyOnInProgress
  );
  const [notifyOnAwaitingFeedback, setNotifyOnAwaitingFeedback] = useState(
    settings?.notifyOnAwaitingFeedback ?? defaults.notifyOnAwaitingFeedback
  );
  const [notifyOnCompleted, setNotifyOnCompleted] = useState(
    settings?.notifyOnCompleted ?? defaults.notifyOnCompleted
  );
  const [inProgressSubject, setInProgressSubject] = useState(
    settings?.inProgressSubject ?? defaults.inProgressSubject
  );
  const [inProgressBody, setInProgressBody] = useState(
    settings?.inProgressBody ?? defaults.inProgressBody
  );
  const [awaitingFeedbackSubject, setAwaitingFeedbackSubject] = useState(
    settings?.awaitingFeedbackSubject ?? defaults.awaitingFeedbackSubject
  );
  const [awaitingFeedbackBody, setAwaitingFeedbackBody] = useState(
    settings?.awaitingFeedbackBody ?? defaults.awaitingFeedbackBody
  );
  const [completedSubject, setCompletedSubject] = useState(
    settings?.completedSubject ?? defaults.completedSubject
  );
  const [completedBody, setCompletedBody] = useState(
    settings?.completedBody ?? defaults.completedBody
  );
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [smtpStatus, setSmtpStatus] = useState<{
    smtpConfigured: boolean;
    fromAddress: string | null;
  } | null>(null);

  useEffect(() => {
    if (settings) {
      setSenderName(settings.senderName);
      setNotifyOnInProgress(settings.notifyOnInProgress);
      setNotifyOnAwaitingFeedback(settings.notifyOnAwaitingFeedback);
      setNotifyOnCompleted(settings.notifyOnCompleted);
      setInProgressSubject(settings.inProgressSubject);
      setInProgressBody(settings.inProgressBody);
      setAwaitingFeedbackSubject(settings.awaitingFeedbackSubject);
      setAwaitingFeedbackBody(settings.awaitingFeedbackBody);
      setCompletedSubject(settings.completedSubject);
      setCompletedBody(settings.completedBody);
    }
  }, [settings]);

  useEffect(() => {
    let active = true;
    fetch('/api/notifications/config-status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) {
          setSmtpStatus(data as { smtpConfigured: boolean; fromAddress: string | null });
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await onSave({
        ownerId,
        senderName,
        notifyOnInProgress,
        notifyOnAwaitingFeedback,
        notifyOnCompleted,
        inProgressSubject,
        inProgressBody,
        awaitingFeedbackSubject,
        awaitingFeedbackBody,
        completedSubject,
        completedBody,
      });
      setSavedBanner(true);
      window.setTimeout(() => setSavedBanner(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Automated Status Update &amp; Email Rules
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Whenever you move a task to In progress, Waiting, or Completed, Deskline publishes a real-time update to the client&apos;s Shared Portal and dispatches an email notification.
            </p>
          </div>
          <div className="shrink-0 text-xs text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 bg-slate-50 dark:bg-slate-800">
            <div className="flex items-center gap-1.5 font-medium text-slate-900 dark:text-slate-100">
              <Mail className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
              <span>
                {smtpStatus?.smtpConfigured
                  ? 'SMTP Email Active'
                  : 'Shared Portal + Mail Draft Mode'}
              </span>
            </div>
            <div className="mt-0.5 text-slate-500 dark:text-slate-400">
              {smtpStatus?.smtpConfigured
                ? `Sending via ${smtpStatus.fromAddress ?? 'configured SMTP'}`
                : 'Add SMTP_HOST, SMTP_USER, SMTP_PASS in Secrets for live SMTP'}
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 sm:p-6 space-y-5">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Sender Signature / Operations Name
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              className="max-w-sm w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Trigger Statuses
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Select which task status transitions automatically trigger client notifications.
            </p>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="min-h-[44px] flex items-center gap-2.5 p-3 border border-slate-200 dark:border-slate-700 rounded-md cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60">
                <input
                  type="checkbox"
                  checked={notifyOnInProgress}
                  onChange={(e) => setNotifyOnInProgress(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-600 text-blue-700 focus:ring-blue-600"
                />
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  In progress
                </span>
              </label>
              <label className="min-h-[44px] flex items-center gap-2.5 p-3 border border-slate-200 dark:border-slate-700 rounded-md cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60">
                <input
                  type="checkbox"
                  checked={notifyOnAwaitingFeedback}
                  onChange={(e) => setNotifyOnAwaitingFeedback(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-600 text-blue-700 focus:ring-blue-600"
                />
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  Waiting
                </span>
              </label>
              <label className="min-h-[44px] flex items-center gap-2.5 p-3 border border-slate-200 dark:border-slate-700 rounded-md cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60">
                <input
                  type="checkbox"
                  checked={notifyOnCompleted}
                  onChange={(e) => setNotifyOnCompleted(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-600 text-blue-700 focus:ring-blue-600"
                />
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  Completed
                </span>
              </label>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 sm:p-6 space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Message &amp; Email Templates
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Available placeholders:{' '}
              <span className="font-mono text-slate-700 dark:text-slate-300">
                {'{{clientName}}, {{businessName}}, {{taskTitle}}, {{status}}, {{portalUrl}}, {{senderName}}'}
              </span>
            </p>
          </div>

          <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4">
            <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">
              1. When moved to In progress
            </div>
            <input
              type="text"
              required
              maxLength={200}
              value={inProgressSubject}
              onChange={(e) => setInProgressSubject(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <textarea
              rows={4}
              required
              maxLength={2000}
              value={inProgressBody}
              onChange={(e) => setInProgressBody(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4">
            <div className="text-xs font-semibold text-amber-700 dark:text-amber-400">
              2. When moved to Waiting
            </div>
            <input
              type="text"
              required
              maxLength={200}
              value={awaitingFeedbackSubject}
              onChange={(e) => setAwaitingFeedbackSubject(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <textarea
              rows={4}
              required
              maxLength={2000}
              value={awaitingFeedbackBody}
              onChange={(e) => setAwaitingFeedbackBody(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4">
            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              3. When moved to Completed
            </div>
            <input
              type="text"
              required
              maxLength={200}
              value={completedSubject}
              onChange={(e) => setCompletedSubject(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <textarea
              rows={4}
              required
              maxLength={2000}
              value={completedBody}
              onChange={(e) => setCompletedBody(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {savedBanner ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <Check className="w-4 h-4" />
                Automation rules saved
              </span>
            ) : (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Changes apply immediately to all subsequent task status updates.
              </span>
            )}
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save Automation Rules'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
