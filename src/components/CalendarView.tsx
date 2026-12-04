import {
  Calendar as CalendarIcon,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  GoogleCalendarAuthExpiredError,
  listGoogleCalendarEvents,
  type GoogleCalendarEvent,
} from '../lib/googleCalendar';
import { formatTaskStatusLabel, type Appointment, type Business, type Milestone, type Task } from '../types';
import type { PendingCalendarAction } from './CalendarConfirmModal';
import { AppointmentStatusText, TaskStatusLabel } from './StatusViews';

interface CalendarViewProps {
  mode: 'va' | 'client';
  appointments: Appointment[];
  tasks: Task[];
  milestones: Milestone[];
  businesses?: Business[];
  accessToken?: string | null;
  tokenExpired?: boolean;
  refreshKey?: number;
  onConnectGoogle?: () => Promise<void>;
  onTokenExpired?: () => void;
  onRequestCalendarAction?: (action: PendingCalendarAction) => void;
  onQuickCreateAppointment?: (dateStr: string) => void;
  onQuickCreateTask?: (dateStr: string) => void;
  onConfirmAppointment?: (appt: Appointment) => Promise<void>;
  onEditTask?: (task: Task) => void;
}

type CalendarLayout = 'month' | 'week';

interface UnifiedCalendarItem {
  id: string;
  kind: 'appointment' | 'task' | 'milestone' | 'google';
  date: string; // YYYY-MM-DD
  time?: string;
  title: string;
  subtitle: string;
  statusLabel: string;
  url?: string;
  rawAppointment?: Appointment;
  rawTask?: Task;
  rawMilestone?: Milestone;
  rawGoogle?: GoogleCalendarEvent;
}

function toDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(d: Date, delta: number): Date {
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + delta);
  return next;
}

function getMonthGridDays(year: number, month: number): Date[] {
  const firstOfMonth = new Date(year, month, 1);
  const startOffset = firstOfMonth.getDay(); // 0=Sun..6=Sat
  const startDate = addDays(firstOfMonth, -startOffset);
  const days: Date[] = [];
  for (let i = 0; i < 42; i++) {
    days.push(addDays(startDate, i));
  }
  return days;
}

function getWeekGridDays(anchor: Date): Date[] {
  const start = addDays(anchor, -anchor.getDay());
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarView({
  mode,
  appointments,
  tasks,
  milestones,
  businesses = [],
  accessToken = null,
  tokenExpired = false,
  refreshKey = 0,
  onConnectGoogle,
  onTokenExpired,
  onRequestCalendarAction,
  onQuickCreateAppointment,
  onQuickCreateTask,
  onConfirmAppointment,
  onEditTask,
}: CalendarViewProps) {
  const todayStr = useMemo(() => toDateStr(new Date()), []);
  const [cursorDate, setCursorDate] = useState<Date>(() => new Date());
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [layout, setLayout] = useState<CalendarLayout>('month');

  // Layer visibility toggles
  const [showAppointments, setShowAppointments] = useState(true);
  const [showTasks, setShowTasks] = useState(true);
  const [showMilestones, setShowMilestones] = useState(true);
  const [showGoogleEvents, setShowGoogleEvents] = useState(true);

  // Google Calendar state (VA mode)
  const [googleEvents, setGoogleEvents] = useState<GoogleCalendarEvent[]>([]);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);

  const visibleDays = useMemo(() => {
    if (layout === 'week') {
      return getWeekGridDays(cursorDate);
    }
    return getMonthGridDays(cursorDate.getFullYear(), cursorDate.getMonth());
  }, [cursorDate, layout]);

  const loadGoogleCalendar = useCallback(async () => {
    if (mode !== 'va' || !accessToken || visibleDays.length === 0) return;
    setLoadingGoogle(true);
    setGoogleError(null);
    try {
      const start = visibleDays[0];
      const end = addDays(visibleDays[visibleDays.length - 1], 1);
      const events = await listGoogleCalendarEvents(accessToken, {
        timeMinIso: start.toISOString(),
        timeMaxIso: end.toISOString(),
      });
      setGoogleEvents(events);
    } catch (err) {
      if (err instanceof GoogleCalendarAuthExpiredError) {
        onTokenExpired?.();
      }
      setGoogleError(
        err instanceof Error ? err.message : 'Unable to load Google Calendar events.'
      );
    } finally {
      setLoadingGoogle(false);
    }
  }, [mode, accessToken, visibleDays, onTokenExpired]);

  useEffect(() => {
    if (mode === 'va' && accessToken) {
      void loadGoogleCalendar();
    } else {
      setGoogleEvents([]);
    }
  }, [mode, accessToken, refreshKey, loadGoogleCalendar]);

  const itemsByDate = useMemo(() => {
    const map = new Map<string, UnifiedCalendarItem[]>();
    const pushItem = (item: UnifiedCalendarItem) => {
      if (!item.date) return;
      const list = map.get(item.date) ?? [];
      list.push(item);
      map.set(item.date, list);
    };

    if (showAppointments) {
      for (const appt of appointments) {
        if (!appt.scheduledDate) continue;
        pushItem({
          id: `appt_${appt.id}`,
          kind: 'appointment',
          date: appt.scheduledDate,
          time: appt.scheduledTime,
          title: appt.title,
          subtitle: `${appt.businessName} · ${appt.meetingType} (${appt.durationMinutes}m)`,
          statusLabel: appt.status,
          url: appt.meetingLink,
          rawAppointment: appt,
        });
      }
    }

    if (showTasks) {
      for (const task of tasks) {
        if (!task.dueDate || task.status === 'Archive') continue;
        pushItem({
          id: `task_${task.id}`,
          kind: 'task',
          date: task.dueDate,
          title: task.title,
          subtitle: `${task.businessName} · ${task.priority} priority`,
          statusLabel: formatTaskStatusLabel(task.status),
          url: task.deliverableUrl,
          rawTask: task,
        });
      }
    }

    if (showMilestones) {
      for (const ms of milestones) {
        if (!ms.targetDate) continue;
        pushItem({
          id: `ms_${ms.id}`,
          kind: 'milestone',
          date: ms.targetDate,
          title: ms.title,
          subtitle: `${ms.businessName} · Milestone Target`,
          statusLabel: ms.status,
          rawMilestone: ms,
        });
      }
    }

    if (mode === 'va' && showGoogleEvents) {
      for (const ev of googleEvents) {
        pushItem({
          id: `gcal_${ev.id}`,
          kind: 'google',
          date: ev.startDate,
          time: ev.startTime,
          title: ev.summary,
          subtitle: ev.location || 'Google Calendar',
          statusLabel: ev.isAllDay ? 'All Day' : 'Google Event',
          url: ev.hangoutLink || ev.htmlLink,
          rawGoogle: ev,
        });
      }
    }

    for (const [date, items] of map.entries()) {
      items.sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
      map.set(date, items);
    }

    return map;
  }, [
    appointments,
    tasks,
    milestones,
    googleEvents,
    mode,
    showAppointments,
    showTasks,
    showMilestones,
    showGoogleEvents,
  ]);

  const selectedItems = itemsByDate.get(selectedDate) ?? [];

  const headerTitle = useMemo(() => {
    if (layout === 'week') {
      const start = visibleDays[0];
      const end = visibleDays[6];
      const fmt = (d: Date) =>
        d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      return `${fmt(start)} – ${fmt(end)}, ${end.getFullYear()}`;
    }
    return cursorDate.toLocaleDateString(undefined, {
      month: 'long',
      year: 'numeric',
    });
  }, [cursorDate, layout, visibleDays]);

  const stepPeriod = (dir: -1 | 1) => {
    if (layout === 'week') {
      setCursorDate((prev) => addDays(prev, dir * 7));
    } else {
      setCursorDate(
        (prev) => new Date(prev.getFullYear(), prev.getMonth() + dir, 1)
      );
    }
  };

  const itemLineStyle = (item: UnifiedCalendarItem) => {
    if (item.kind === 'appointment') {
      return item.statusLabel === 'Cancelled'
        ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 line-through'
        : 'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-200/80 dark:border-blue-900/70';
    }
    if (item.kind === 'google') {
      return 'bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border border-sky-200/80 dark:border-sky-900/70';
    }
    if (item.kind === 'milestone') {
      return 'bg-violet-50 dark:bg-violet-950/60 text-violet-800 dark:text-violet-300 border border-violet-200/80 dark:border-violet-900/70';
    }
    if (item.statusLabel === 'Completed') {
      return 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-900/70';
    }
    if (item.statusLabel === 'Awaiting Feedback') {
      return 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-900/70';
    }
    return 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700';
  };

  const findBusinessEmail = (businessId: string) =>
    businesses.find((b) => b.id === businessId)?.clientEmail ?? '';

  return (
    <div className="space-y-5">
      {/* Top Calendar Controls Bar */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => stepPeriod(-1)}
              className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              aria-label="Previous period"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setCursorDate(now);
                setSelectedDate(toDateStr(now));
              }}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => stepPeriod(1)}
              className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
              aria-label="Next period"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
            {headerTitle}
          </h2>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Source filter toggles */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg flex-wrap">
            <button
              type="button"
              onClick={() => setShowAppointments((v) => !v)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                showAppointments
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Meetings
            </button>
            <button
              type="button"
              onClick={() => setShowTasks((v) => !v)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                showTasks
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Task Deadlines
            </button>
            <button
              type="button"
              onClick={() => setShowMilestones((v) => !v)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                showMilestones
                  ? 'bg-white dark:bg-slate-900 text-violet-700 dark:text-violet-400 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Milestones
            </button>
            {mode === 'va' && (
              <button
                type="button"
                onClick={() => setShowGoogleEvents((v) => !v)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                  showGoogleEvents
                    ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-400 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Google Calendar
              </button>
            )}
          </div>

          {/* Month / Week switcher */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setLayout('month')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                layout === 'month'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Month
            </button>
            <button
              type="button"
              onClick={() => setLayout('week')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                layout === 'week'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Week
            </button>
          </div>

          {/* Google Calendar Connect / Refresh (VA only) */}
          {mode === 'va' &&
            (accessToken ? (
              <button
                type="button"
                disabled={loadingGoogle}
                onClick={() => void loadGoogleCalendar()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${loadingGoogle ? 'animate-spin' : ''}`}
                />
                Sync Google
              </button>
            ) : (
              onConnectGoogle && (
                <button
                  type="button"
                  onClick={() => void onConnectGoogle()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
                >
                  <CalendarIcon className="w-3.5 h-3.5" />
                  {tokenExpired ? 'Reconnect Google Calendar' : 'Connect Google Calendar'}
                </button>
              )
            ))}
        </div>
      </section>

      {mode === 'va' && (googleError || (tokenExpired && !accessToken)) && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-300 rounded-lg px-4 py-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span>
            {googleError ||
              'Google Calendar session expired or cleared after a page refresh. Click Reconnect Google to resume syncing events.'}
          </span>
          {onConnectGoogle && (
            <button
              type="button"
              onClick={() => void onConnectGoogle()}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              Reconnect Google
            </button>
          )}
        </div>
      )}

      {/* Main Grid + Day Agenda */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="py-2 px-1 sm:py-2.5 sm:px-2 text-center text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400"
              >
                <span className="sm:hidden">{day.slice(0, 1)}</span>
                <span className="hidden sm:inline">{day}</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-slate-200 dark:divide-slate-800">
            {visibleDays.map((dayObj) => {
              const dateStr = toDateStr(dayObj);
              const isCurrentMonth =
                layout === 'week' || dayObj.getMonth() === cursorDate.getMonth();
              const isToday = dateStr === todayStr;
              const isSelected = dateStr === selectedDate;
              const dayItems = itemsByDate.get(dateStr) ?? [];
              const maxPreview = layout === 'week' ? 8 : 3;

              return (
                <div
                  key={dateStr}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedDate(dateStr)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedDate(dateStr);
                    }
                  }}
                  className={`${
                    layout === 'week' ? 'min-h-[160px] sm:min-h-[260px]' : 'min-h-[62px] sm:min-h-[108px]'
                  } p-1 sm:p-2 text-left transition-colors cursor-pointer min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 ${
                    isSelected
                      ? 'bg-blue-50/60 dark:bg-blue-950/30'
                      : isCurrentMonth
                        ? 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        : 'bg-slate-50/70 dark:bg-slate-950/50 text-slate-400 dark:text-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-0.5 mb-1">
                    <span
                      className={`inline-flex items-center justify-center w-5 h-5 sm:w-6 sm:h-6 text-[11px] sm:text-xs font-mono tabular-nums rounded ${
                        isToday
                          ? 'bg-blue-600 text-white font-bold'
                          : isSelected
                            ? 'text-blue-700 dark:text-blue-300 font-bold'
                            : isCurrentMonth
                              ? 'text-slate-700 dark:text-slate-200 font-medium'
                              : 'text-slate-400 dark:text-slate-600'
                      }`}
                    >
                      {dayObj.getDate()}
                    </span>
                    {dayItems.length > 0 && (
                      <span className="text-[10px] font-mono tabular-nums text-blue-700 dark:text-blue-400 font-semibold sm:text-slate-400 sm:dark:text-slate-500 sm:font-normal">
                        {dayItems.length}
                      </span>
                    )}
                  </div>

                  <div className="hidden sm:block space-y-1">
                    {dayItems.slice(0, maxPreview).map((item) => (
                      <div
                        key={item.id}
                        className={`px-1.5 py-0.5 rounded text-[11px] leading-tight truncate ${itemLineStyle(
                          item
                        )}`}
                        title={`${item.time ? `${item.time} · ` : ''}${item.title}`}
                      >
                        {item.time ? (
                          <span className="font-mono tabular-nums mr-1">
                            {item.time}
                          </span>
                        ) : null}
                        <span>{item.title}</span>
                      </div>
                    ))}
                    {dayItems.length > maxPreview && (
                      <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 px-1">
                        +{dayItems.length - maxPreview} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Day Agenda & Quick Scheduling Panel */}
        <section className="xl:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                  {selectedDate === todayStr ? `Today · ${selectedDate}` : selectedDate}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {selectedItems.length} scheduled item{selectedItems.length === 1 ? '' : 's'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {onQuickCreateAppointment && (
                <button
                  type="button"
                  onClick={() => onQuickCreateAppointment(selectedDate)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {mode === 'client' ? 'Book Meeting' : 'New Meeting'}
                </button>
              )}
              {mode === 'va' && onQuickCreateTask && (
                <button
                  type="button"
                  onClick={() => onQuickCreateTask(selectedDate)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Task Deadline
                </button>
              )}
              {mode === 'va' && onRequestCalendarAction && (
                <button
                  type="button"
                  onClick={() =>
                    onRequestCalendarAction({
                      actionType: 'create_event',
                      summary: 'Client Operations Sync',
                      date: selectedDate,
                      time: '10:00',
                      durationMinutes: 30,
                      attendeeEmail: businesses[0]?.clientEmail ?? '',
                      location: '',
                      description: '',
                      contextLabel: `Add a new event on ${selectedDate} to your primary Google Calendar.`,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  Google Event
                </button>
              )}
            </div>
          </div>

          {selectedItems.length === 0 ? (
            <div className="p-8 text-center">
              <CalendarIcon className="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto" />
              <p className="mt-2.5 text-sm font-medium text-slate-800 dark:text-slate-200">
                Nothing Scheduled
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Select any day on the calendar or schedule a meeting or deadline above.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-[540px] overflow-y-auto">
              {selectedItems.map((item) => (
                <div key={item.id} className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {item.kind === 'appointment'
                        ? 'Appointment'
                        : item.kind === 'google'
                          ? 'Google Calendar'
                          : item.kind === 'milestone'
                            ? 'Milestone Target'
                            : 'Task Deadline'}
                    </span>
                    {item.time && (
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Clock className="w-3 h-3" />
                        {item.time}
                      </span>
                    )}
                  </div>

                  {item.rawTask && onEditTask ? (
                    <button
                      type="button"
                      onClick={() => onEditTask(item.rawTask!)}
                      className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400 text-left block"
                    >
                      {item.title}
                    </button>
                  ) : (
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.title}
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                    <span>{item.subtitle}</span>
                    <span aria-hidden="true">·</span>
                    {item.rawAppointment ? (
                      <AppointmentStatusText status={item.rawAppointment.status} />
                    ) : item.rawTask ? (
                      <TaskStatusLabel status={item.rawTask.status} />
                    ) : (
                      <span>{item.statusLabel}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap pt-1">
                    {item.url && /^https?:\/\//i.test(item.url) && (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                      >
                        <ExternalLink className="w-3 h-3" />
                        {item.kind === 'google' ? 'Open in Google' : 'Open Link'}
                      </a>
                    )}

                    {mode === 'va' &&
                      item.rawAppointment &&
                      item.rawAppointment.status === 'Requested' &&
                      onConfirmAppointment && (
                        <button
                          type="button"
                          onClick={() => void onConfirmAppointment(item.rawAppointment!)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Confirm
                        </button>
                      )}

                    {mode === 'va' &&
                      item.rawAppointment &&
                      onRequestCalendarAction && (
                        <button
                          type="button"
                          onClick={() => {
                            const appt = item.rawAppointment!;
                            onRequestCalendarAction({
                              actionType: 'create_event',
                              appointmentId: appt.id,
                              createGoogleMeet: !appt.meetingLink,
                              summary: `${appt.title} (${appt.businessName})`,
                              date: appt.scheduledDate,
                              time: appt.scheduledTime,
                              durationMinutes: appt.durationMinutes,
                              attendeeEmail:
                                appt.clientEmail || findBusinessEmail(appt.businessId),
                              location: appt.meetingLink || '',
                              description: appt.details || '',
                              contextLabel: `Sync "${appt.title}" with ${appt.clientName} to your primary Google Calendar.`,
                            });
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded"
                        >
                          <CalendarPlus className="w-3 h-3" />
                          Add to Google
                        </button>
                      )}

                    {mode === 'va' &&
                      item.rawGoogle &&
                      onRequestCalendarAction && (
                        <button
                          type="button"
                          onClick={() => {
                            const ev = item.rawGoogle!;
                            onRequestCalendarAction({
                              actionType: 'delete_event',
                              eventId: ev.id,
                              summary: ev.summary,
                              date: ev.startDate,
                              time: ev.startTime,
                              durationMinutes: 30,
                              attendeeEmail: '',
                              location: ev.location,
                              description: ev.description,
                              contextLabel: `Remove "${ev.summary}" from your Google Calendar.`,
                            });
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/50 rounded"
                        >
                          <Trash2 className="w-3 h-3" />
                          Remove
                        </button>
                      )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
