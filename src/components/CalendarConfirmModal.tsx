import { AlertTriangle, CalendarPlus, Trash2, X } from 'lucide-react';
import { useState } from 'react';

export type CalendarActionType = 'create_event' | 'delete_event';

export interface PendingCalendarAction {
  actionType: CalendarActionType;
  eventId?: string;
  appointmentId?: string;
  createGoogleMeet?: boolean;
  summary: string;
  date: string;
  time: string;
  durationMinutes: number;
  attendeeEmail: string;
  location: string;
  description: string;
  contextLabel?: string;
}

interface CalendarConfirmModalProps {
  action: PendingCalendarAction;
  onClose: () => void;
  onConfirm: (finalAction: PendingCalendarAction) => Promise<void>;
}

export function CalendarConfirmModal({
  action,
  onClose,
  onConfirm,
}: CalendarConfirmModalProps) {
  const [summary, setSummary] = useState(action.summary);
  const [date, setDate] = useState(action.date);
  const [time, setTime] = useState(action.time);
  const [durationMinutes, setDurationMinutes] = useState(
    String(action.durationMinutes || 30)
  );
  const [attendeeEmail, setAttendeeEmail] = useState(action.attendeeEmail);
  const [location, setLocation] = useState(action.location);
  const [description, setDescription] = useState(action.description);
  const [createGoogleMeet, setCreateGoogleMeet] = useState(
    Boolean(action.createGoogleMeet)
  );
  const [submitting, setSubmitting] = useState(false);

  const isDelete = action.actionType === 'delete_event';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await onConfirm({
        ...action,
        summary: summary.trim(),
        date,
        time,
        durationMinutes: Math.max(15, Number(durationMinutes) || 30),
        attendeeEmail: attendeeEmail.trim(),
        location: createGoogleMeet ? '' : location.trim(),
        description,
        createGoogleMeet,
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
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {isDelete ? (
              <AlertTriangle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0" />
            ) : (
              <CalendarPlus className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
            )}
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              {isDelete
                ? 'Confirm Delete Google Calendar Event'
                : 'Confirm Add Event to Google Calendar'}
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

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          {action.contextLabel && (
            <div className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-3.5 py-2.5">
              {action.contextLabel}
            </div>
          )}

          {isDelete ? (
            <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
              <p>
                Are you sure you want to remove this event from your Google Calendar? This action cannot be undone.
              </p>
              <div className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs space-y-1">
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  {action.summary}
                </div>
                <div className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {action.date} {action.time ? `at ${action.time}` : '(All day)'}
                </div>
              </div>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Event Title
                </label>
                <input
                  type="text"
                  required
                  maxLength={200}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Start Time
                  </label>
                  <input
                    type="time"
                    required
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Duration
                  </label>
                  <select
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                    className={inputClass}
                  >
                    <option value="15">15 min</option>
                    <option value="30">30 min</option>
                    <option value="45">45 min</option>
                    <option value="60">60 min</option>
                    <option value="90">90 min</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Client Attendee Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={attendeeEmail}
                    onChange={(e) => setAttendeeEmail(e.target.value)}
                    placeholder="client@company.com"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Meeting Link / Location
                  </label>
                  <input
                    type="text"
                    maxLength={500}
                    disabled={createGoogleMeet}
                    value={createGoogleMeet ? '' : location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder={
                      createGoogleMeet
                        ? 'Google Meet link will be created automatically'
                        : 'https://zoom.us/j/... or https://meet.google.com/...'
                    }
                    className={`${inputClass} disabled:opacity-60`}
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 p-3 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 cursor-pointer">
                <input
                  type="checkbox"
                  checked={createGoogleMeet}
                  onChange={(e) => setCreateGoogleMeet(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span className="text-xs leading-relaxed">
                  <span className="font-semibold text-slate-800 dark:text-slate-100 block">
                    Create Google Meet link
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    Generates a Google Meet room on the Calendar event{action.appointmentId ? ' and saves it to this appointment' : ''}.
                  </span>
                </span>
              </label>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Description / Agenda
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className={inputClass}
                />
              </div>
            </>
          )}

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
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
                isDelete
                  ? 'bg-red-700 hover:bg-red-800'
                  : 'bg-blue-700 hover:bg-blue-800'
              }`}
            >
              {isDelete ? (
                <>
                  <Trash2 className="w-3.5 h-3.5" />
                  {submitting ? 'Removing...' : 'Confirm Delete Event'}
                </>
              ) : (
                <>
                  <CalendarPlus className="w-3.5 h-3.5" />
                  {submitting ? 'Adding...' : 'Confirm & Add Event'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
