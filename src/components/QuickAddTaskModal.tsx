import { Building2, Plus, X, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  BLUEPRINT_LIMITS,
  sanitizeText,
  type Business,
  type TaskPriority,
  type TaskStatus,
} from '../types';

export interface QuickAddTaskFormData {
  businessId: string;
  title: string;
  priority: TaskPriority;
  dueDate: string;
  status: TaskStatus;
  description: string;
}

interface QuickAddTaskModalProps {
  businesses: Business[];
  defaultBusiness: Business;
  defaultDueDate: string;
  onClose: () => void;
  onSave: (data: QuickAddTaskFormData) => Promise<void>;
}

export function QuickAddTaskModal({
  businesses,
  defaultBusiness,
  defaultDueDate,
  onClose,
  onSave,
}: QuickAddTaskModalProps) {
  const [businessId, setBusinessId] = useState(defaultBusiness.id);
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [status, setStatus] = useState<TaskStatus>('To Do');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, saving]);

  const activeTarget =
    businesses.find((b) => b.id === businessId) ?? defaultBusiness;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const cleanTitle = sanitizeText(title, BLUEPRINT_LIMITS.titleMax);
    if (!cleanTitle) {
      setErrorMessage('Enter a task title.');
      return;
    }

    setErrorMessage(null);
    setSaving(true);
    try {
      await onSave({
        businessId: activeTarget.id,
        title: cleanTitle,
        priority,
        dueDate: sanitizeText(dueDate, BLUEPRINT_LIMITS.dateMax),
        status,
        description: sanitizeText(description, BLUEPRINT_LIMITS.descriptionMax),
      });
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to create task.'
      );
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-60';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-add-task-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="quick-add-task-title"
                className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate"
              >
                Quick Add Task
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Most recent client: <span className="font-medium text-slate-700 dark:text-slate-200">{activeTarget.name}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4">
          {errorMessage && (
            <div className="px-3 py-2 text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 rounded-md">
              {errorMessage}
            </div>
          )}

          {businesses.length > 1 && (
            <div>
              <label
                htmlFor="quick-task-business"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Client Business
              </label>
              <div className="relative">
                <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="quick-task-business"
                  disabled={saving}
                  value={activeTarget.id}
                  onChange={(e) => setBusinessId(e.target.value)}
                  className={`${inputClass} pl-8`}
                >
                  {businesses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                      {b.id === defaultBusiness.id ? ' (Most recent)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="quick-task-title-input"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Task Title
            </label>
            <input
              id="quick-task-title-input"
              type="text"
              autoFocus
              required
              maxLength={BLUEPRINT_LIMITS.titleMax}
              disabled={saving}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Send weekly client inbox summary"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="quick-task-priority"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Priority
              </label>
              <select
                id="quick-task-priority"
                disabled={saving}
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className={inputClass}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="quick-task-status"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Status
              </label>
              <select
                id="quick-task-status"
                disabled={saving}
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className={inputClass}
              >
                <option value="To Do">To do</option>
                <option value="In Progress">In progress</option>
                <option value="Awaiting Feedback">Waiting</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="quick-task-due"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Due Date
              </label>
              <input
                id="quick-task-due"
                type="date"
                disabled={saving}
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className={`${inputClass} font-mono text-xs`}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="quick-task-notes"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Notes <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <input
              id="quick-task-notes"
              type="text"
              maxLength={BLUEPRINT_LIMITS.descriptionMax}
              disabled={saving}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief context or deliverable note..."
              className={inputClass}
            />
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              {saving ? 'Adding...' : 'Add Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
