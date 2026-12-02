import { AlertTriangle, FileEdit, Mail, Send, Trash2, X } from 'lucide-react';
import { useState } from 'react';

export type GmailActionType = 'send_email' | 'create_draft' | 'trash_message';

export interface PendingGmailAction {
  actionType: GmailActionType;
  to: string;
  subject: string;
  body: string;
  threadId?: string;
  messageId?: string;
  contextLabel?: string;
}

interface GmailConfirmModalProps {
  action: PendingGmailAction;
  onClose: () => void;
  onConfirm: (finalAction: PendingGmailAction) => Promise<void>;
}

export function GmailConfirmModal({
  action,
  onClose,
  onConfirm,
}: GmailConfirmModalProps) {
  const [to, setTo] = useState(action.to);
  const [subject, setSubject] = useState(action.subject);
  const [body, setBody] = useState(action.body);
  const [submitting, setSubmitting] = useState(false);

  const isTrash = action.actionType === 'trash_message';
  const isDraft = action.actionType === 'create_draft';

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await onConfirm({
        ...action,
        to: to.trim(),
        subject: subject.trim(),
        body,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/75 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {isTrash ? (
              <AlertTriangle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0" />
            ) : isDraft ? (
              <FileEdit className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
            ) : (
              <Mail className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
            )}
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              {isTrash
                ? 'Confirm Move Email to Trash'
                : isDraft
                  ? 'Confirm Save Gmail Draft'
                  : 'Confirm Send Email via Gmail'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="p-4 sm:p-6 space-y-4">
          {action.contextLabel && (
            <div className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-3.5 py-2.5">
              {action.contextLabel}
            </div>
          )}

          {isTrash ? (
            <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
              <p>
                Are you sure you want to move this message in your Gmail account to Trash?
              </p>
              <div className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs space-y-1">
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  {action.subject}
                </div>
                <div className="text-slate-500 dark:text-slate-400">From: {action.to}</div>
              </div>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Recipient Email
                </label>
                <input
                  type="email"
                  required
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  placeholder="client@company.com"
                  className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  required
                  maxLength={240}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Message Content
                </label>
                <textarea
                  rows={6}
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </>
          )}

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-md transition-colors disabled:opacity-50 ${
                isTrash
                  ? 'bg-red-700 hover:bg-red-800'
                  : 'bg-blue-700 hover:bg-blue-800'
              }`}
            >
              {isTrash ? (
                <>
                  <Trash2 className="w-3.5 h-3.5" />
                  {submitting ? 'Moving...' : 'Move to Trash'}
                </>
              ) : isDraft ? (
                <>
                  <FileEdit className="w-3.5 h-3.5" />
                  {submitting ? 'Saving Draft...' : 'Save Draft to Gmail'}
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  {submitting ? 'Sending...' : 'Confirm & Send via Gmail'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
