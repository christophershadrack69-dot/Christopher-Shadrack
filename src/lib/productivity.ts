import type { Business, Task, TimeEntry } from '../types';

export interface WeekWindow {
  thisWeekStart: string;
  thisWeekEnd: string;
  prevWeekStart: string;
  prevWeekEnd: string;
  thisWeekLabel: string;
  prevWeekLabel: string;
  todayIso: string;
}

export interface BusinessProductivityPoint {
  businessId: string;
  businessName: string;
  shortName: string;
  thisWeekHours: number;
  previousWeekHours: number;
  deltaHours: number;
  deltaPct: number | null;
  retainerHoursMonthly: number;
}

export function formatLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysToDate(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function formatShortDateRange(start: Date, end: Date): string {
  const fmt = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  });
  return `${fmt.format(start)} – ${fmt.format(end)}`;
}

export function getWeekWindow(referenceDate: Date = new Date()): WeekWindow {
  const day = referenceDate.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const thisMonday = addDaysToDate(referenceDate, diffToMonday);
  const thisSunday = addDaysToDate(thisMonday, 6);
  const prevMonday = addDaysToDate(thisMonday, -7);
  const prevSunday = addDaysToDate(thisMonday, -1);

  return {
    thisWeekStart: formatLocalIsoDate(thisMonday),
    thisWeekEnd: formatLocalIsoDate(thisSunday),
    prevWeekStart: formatLocalIsoDate(prevMonday),
    prevWeekEnd: formatLocalIsoDate(prevSunday),
    thisWeekLabel: formatShortDateRange(thisMonday, thisSunday),
    prevWeekLabel: formatShortDateRange(prevMonday, prevSunday),
    todayIso: formatLocalIsoDate(referenceDate),
  };
}

function roundHours(val: number): number {
  return Math.round(val * 100) / 100;
}

function truncateLabel(name: string, maxLen = 18): string {
  if (name.length <= maxLen) return name;
  return `${name.slice(0, maxLen - 1).trimEnd()}…`;
}

export function calculateBusinessWeeklyProductivity(
  businesses: Business[],
  tasks: Task[],
  timeEntries: TimeEntry[],
  referenceDate: Date = new Date()
): {
  window: WeekWindow;
  series: BusinessProductivityPoint[];
  totalThisWeek: number;
  totalPrevWeek: number;
  totalDelta: number;
  totalDeltaPct: number | null;
} {
  const window = getWeekWindow(referenceDate);

  const series: BusinessProductivityPoint[] = businesses.map((biz) => {
    const bizEntries = timeEntries.filter((e) => e.businessId === biz.id);
    const bizTasks = tasks.filter((t) => t.businessId === biz.id);

    let thisWeekHours = 0;
    let previousWeekHours = 0;
    const recordedByTask = new Map<string, number>();

    for (const entry of bizEntries) {
      const hours = Number.isFinite(entry.hours) ? entry.hours : 0;
      recordedByTask.set(
        entry.taskId,
        (recordedByTask.get(entry.taskId) ?? 0) + hours
      );
      if (
        entry.loggedDate >= window.thisWeekStart &&
        entry.loggedDate <= window.thisWeekEnd
      ) {
        thisWeekHours += hours;
      } else if (
        entry.loggedDate >= window.prevWeekStart &&
        entry.loggedDate <= window.prevWeekEnd
      ) {
        previousWeekHours += hours;
      }
    }

    // Legacy fallback: include any task.loggedHours not yet backed by timeEntries
    for (const task of bizTasks) {
      const recorded = recordedByTask.get(task.id) ?? 0;
      const legacyUnrecorded = Math.max(0, (task.loggedHours || 0) - recorded);
      if (legacyUnrecorded <= 0) continue;

      let taskDateIso = window.todayIso;
      if (task.updatedAt && typeof task.updatedAt.toDate === 'function') {
        taskDateIso = formatLocalIsoDate(task.updatedAt.toDate());
      } else if (task.createdAt && typeof task.createdAt.toDate === 'function') {
        taskDateIso = formatLocalIsoDate(task.createdAt.toDate());
      }

      if (
        taskDateIso >= window.thisWeekStart &&
        taskDateIso <= window.thisWeekEnd
      ) {
        thisWeekHours += legacyUnrecorded;
      } else if (
        taskDateIso >= window.prevWeekStart &&
        taskDateIso <= window.prevWeekEnd
      ) {
        previousWeekHours += legacyUnrecorded;
      }
    }

    const roundedThis = roundHours(thisWeekHours);
    const roundedPrev = roundHours(previousWeekHours);
    const deltaHours = roundHours(roundedThis - roundedPrev);
    const deltaPct =
      roundedPrev > 0 ? Math.round((deltaHours / roundedPrev) * 100) : null;

    return {
      businessId: biz.id,
      businessName: biz.name,
      shortName: truncateLabel(biz.name),
      thisWeekHours: roundedThis,
      previousWeekHours: roundedPrev,
      deltaHours,
      deltaPct,
      retainerHoursMonthly: biz.retainerHoursMonthly,
    };
  });

  const totalThisWeek = roundHours(
    series.reduce((sum, item) => sum + item.thisWeekHours, 0)
  );
  const totalPrevWeek = roundHours(
    series.reduce((sum, item) => sum + item.previousWeekHours, 0)
  );
  const totalDelta = roundHours(totalThisWeek - totalPrevWeek);
  const totalDeltaPct =
    totalPrevWeek > 0 ? Math.round((totalDelta / totalPrevWeek) * 100) : null;

  return {
    window,
    series,
    totalThisWeek,
    totalPrevWeek,
    totalDelta,
    totalDeltaPct,
  };
}
