import { FileSpreadsheet, X } from 'lucide-react';
import { useState } from 'react';

export type SheetsActionType = 'create_sheet';

export interface PendingSheetsAction {
  actionType: SheetsActionType;
  title: string;
  tabTitle: string;
  headerColumns: string;
  contextLabel?: string;
}

interface SheetsConfirmModalProps {
  action: PendingSheetsAction;
  onClose: () => void;
  onConfirm: (finalAction: PendingSheetsAction) => Promise<void>;
}

export function SheetsConfirmModal({
  action,
  onClose,
  onConfirm,
}: SheetsConfirmModalProps) {
  const [title, setTitle] = useState(action.title);
  const [tabTitle, setTabTitle] = useState(action.tabTitle || 'Overview');
  const [headerColumns, setHeaderColumns] = useState(action.headerColumns);
  const [submitting, setSubmitting] = useState(false);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await onConfirm({
        ...action,
        title: title.trim() || action.title,
        tabTitle: tabTitle.trim() || 'Overview',
        headerColumns: headerColumns.trim(),
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/75 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileSpreadsheet className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              Confirm Create Google Sheet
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

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Spreadsheet Title
            </label>
            <input
              type="text"
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              First Sheet Tab Name
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={tabTitle}
              onChange={(e) => setTabTitle(e.target.value)}
              placeholder="Overview"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Initial Column Headers (comma-separated, optional)
            </label>
            <input
              type="text"
              maxLength={500}
              value={headerColumns}
              onChange={(e) => setHeaderColumns(e.target.value)}
              placeholder="Date, Item, Category, Status, Notes"
              className={inputClass}
            />
          </div>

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
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors disabled:opacity-50"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              {submitting ? 'Creating...' : 'Confirm & Create Sheet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
