import { CalendarClock, CheckCircle2, ExternalLink, Plus, Trash2, Video, X } from 'lucide-react';
import { useState } from 'react';
import type {
  Appointment,
  AppointmentStatus,
  Business,
  MeetingType,
} from '../types';
import { AppointmentStatusText } from './StatusViews';

interface AppointmentsViewProps {
  appointments: Appointment[];
  businesses: Business[];
  defaultBusinessId?: string;
  onCreateAppointment: (data: {
    businessId: string;
    title: string;
    meetingType: MeetingType;
    scheduledDate: string;
    scheduledTime: string;
    durationMinutes: number;
    details: string;
    meetingLink: string;
    createGoogleMeet?: boolean;
    status: AppointmentStatus;
  }) => Promise<void>;
  onUpdateAppointment: (
    appt: Appointment,
    updates: {
      status?: AppointmentStatus;
      meetingLink?: string;
      scheduledDate?: string;
      scheduledTime?: string;
    }
  ) => Promise<void>;
  onDeleteAppointment: (appt: Appointment) => Promise<void>;
}

export function AppointmentsView({
  appointments,
  businesses,
  defaultBusinessId,
  onCreateAppointment,
  onUpdateAppointment,
  onDeleteAppointment,
}: AppointmentsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | AppointmentStatus>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLinkAppt, setEditingLinkAppt] = useState<Appointment | null>(null);
  const [linkDraft, setLinkDraft] = useState('');

  const filtered = appointments.filter(
    (a) => statusFilter === 'All' || a.status === statusFilter
  );

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Appointments & Client Consultations ({filtered.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Confirm client meeting requests, attach video links, and coordinate scheduled syncs
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg flex-wrap">
            {(['All', 'Requested', 'Confirmed', 'Completed', 'Cancelled'] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`min-h-[44px] sm:min-h-0 px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                    statusFilter === st
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {st}
                </button>
              )
            )}
          </div>

          <button
            type="button"
            disabled={businesses.length === 0}
            onClick={() => setModalOpen(true)}
            className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 sm:py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
            Schedule Meeting
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 text-center">
          <CalendarClock className="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
            No Appointments Scheduled
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Consultations booked by clients from their Shared Portal or scheduled by you will appear here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {filtered.map((appt) => (
            <div
              key={appt.id}
              className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {appt.businessName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{appt.meetingType}</span>
                  <span aria-hidden="true">·</span>
                  <AppointmentStatusText status={appt.status} />
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {appt.scheduledDate} at {appt.scheduledTime} ({appt.durationMinutes} min)
                  </span>
                </div>
                <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {appt.title}
                </h3>
                {appt.details && (
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    {appt.details}
                  </p>
                )}
                {appt.meetingLink && /^https?:\/\//i.test(appt.meetingLink) && (
                  <a
                    href={appt.meetingLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Join Meeting Link
                  </a>
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2 shrink-0 flex-wrap w-full lg:w-auto">
                {appt.status === 'Requested' && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateAppointment(appt, {
                        status: 'Confirmed',
                        meetingLink:
                          appt.meetingLink ||
                          `https://meet.google.com/deskline-${appt.id.slice(-6)}`,
                      })
                    }
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Confirm
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setEditingLinkAppt(appt);
                    setLinkDraft(appt.meetingLink ?? '');
                  }}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
                >
                  <Video className="w-3.5 h-3.5" />
                  {appt.meetingLink ? 'Edit Link' : 'Add Link'}
                </button>

                <select
                  value={appt.status}
                  onChange={(e) =>
                    onUpdateAppointment(appt, {
                      status: e.target.value as AppointmentStatus,
                    })
                  }
                  aria-label={`Status for ${appt.title}`}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-0 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="Requested">Requested</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Rescheduled">Rescheduled</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>

                <button
                  type="button"
                  onClick={() => onDeleteAppointment(appt)}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 sm:px-1.5 py-1.5 text-xs font-medium text-slate-500 hover:text-red-700 dark:hover:text-red-400 border border-slate-200 dark:border-slate-700 sm:border-transparent rounded-md"
                  aria-label={`Delete ${appt.title}`}
                >
                  <Trash2 className="w-4 h-4" />
                  <span className="sm:hidden">Delete Meeting</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && businesses.length > 0 && (
        <AppointmentModal
          businesses={businesses}
          defaultBusinessId={defaultBusinessId}
          onClose={() => setModalOpen(false)}
          onSave={onCreateAppointment}
        />
      )}

      {editingLinkAppt && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-md w-full p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Meeting Link for {editingLinkAppt.title}
              </h3>
              <button
                type="button"
                onClick={() => setEditingLinkAppt(null)}
                aria-label="Close"
                className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="url"
              maxLength={500}
              value={linkDraft}
              onChange={(e) => setLinkDraft(e.target.value)}
              placeholder="https://meet.google.com/..."
              className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingLinkAppt(null)}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-3.5 py-2 sm:py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onUpdateAppointment(editingLinkAppt, {
                    meetingLink: linkDraft,
                  });
                  setEditingLinkAppt(null);
                }}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-3.5 py-2 sm:py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md"
              >
                Save Link
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export function AppointmentModal({
  businesses,
  defaultBusinessId,
  defaultDate,
  onClose,
  onSave,
}: {
  businesses: Business[];
  defaultBusinessId?: string;
  defaultDate?: string;
  onClose: () => void;
  onSave: (data: {
    businessId: string;
    title: string;
    meetingType: MeetingType;
    scheduledDate: string;
    scheduledTime: string;
    durationMinutes: number;
    details: string;
    meetingLink: string;
    createGoogleMeet?: boolean;
    status: AppointmentStatus;
  }) => Promise<void>;
}) {
  const [businessId, setBusinessId] = useState(
    defaultBusinessId ?? businesses[0]?.id ?? ''
  );
  const [title, setTitle] = useState('');
  const [meetingType, setMeetingType] = useState<MeetingType>('Consultation');
  const [scheduledDate, setScheduledDate] = useState(
    defaultDate || new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)
  );
  const [scheduledTime, setScheduledTime] = useState('10:00');
  const [durationMinutes, setDurationMinutes] = useState('30');
  const [details, setDetails] = useState('');
  const [meetingLink, setMeetingLink] = useState('');
  const [createGoogleMeet, setCreateGoogleMeet] = useState(false);
  const [status, setStatus] = useState<AppointmentStatus>('Confirmed');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessId || saving) return;
    setSaving(true);
    try {
      await onSave({
        businessId,
        title,
        meetingType,
        scheduledDate,
        scheduledTime,
        durationMinutes: Number(durationMinutes) || 30,
        details,
        meetingLink: createGoogleMeet ? '' : meetingLink,
        createGoogleMeet,
        status,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/75 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Schedule Client Appointment
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Client Business
              </label>
              <select
                required
                value={businessId}
                onChange={(e) => setBusinessId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Meeting Type
              </label>
              <select
                value={meetingType}
                onChange={(e) => setMeetingType(e.target.value as MeetingType)}
                className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="Consultation">Consultation</option>
                <option value="Kickoff Call">Kickoff Call</option>
                <option value="Weekly Sync">Weekly Sync</option>
                <option value="Strategy Review">Strategy Review</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Meeting Topic
            </label>
            <input
              type="text"
              required
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Weekly operations & inbox review"
              className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Date
              </label>
              <input
                type="date"
                required
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Time
              </label>
              <input
                type="time"
                required
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Duration
              </label>
              <select
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="15">15 min</option>
                <option value="30">30 min</option>
                <option value="45">45 min</option>
                <option value="60">60 min</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Initial Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AppointmentStatus)}
                className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="Confirmed">Confirmed</option>
                <option value="Requested">Requested</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Video / Call Link (Zoom or custom, optional)
              </label>
              <input
                type="url"
                maxLength={500}
                disabled={createGoogleMeet}
                value={createGoogleMeet ? '' : meetingLink}
                onChange={(e) => setMeetingLink(e.target.value)}
                placeholder={
                  createGoogleMeet
                    ? 'Google Meet link will be created automatically'
                    : 'https://zoom.us/j/... or https://meet.google.com/...'
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-60"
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
                Adds this appointment to Google Calendar with a live Google Meet link and saves it on the booking. Leave unchecked to paste a Zoom or custom link above.
              </span>
            </span>
          </label>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Agenda & Notes
            </label>
            <textarea
              rows={3}
              maxLength={1500}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Topics to cover and preparation items..."
              className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md disabled:opacity-50"
            >
              {saving ? 'Scheduling...' : 'Save Appointment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
