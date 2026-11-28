import type { Task } from '../types';

export interface DueSoonStatus {
  isDueWithin48Hours: boolean;
  label: string;
}

const FORTY_EIGHT_HOURS_MS = 48 * 60 * 60 * 1000;

export function getDueWithin48HoursStatus(
  task: Pick<Task, 'status' | 'dueDate'>,
  now: Date = new Date()
): DueSoonStatus {
  if (task.status === 'Completed' || task.status === 'Archive' || !task.dueDate) {
    return { isDueWithin48Hours: false, label: '' };
  }

  const raw = task.dueDate.trim();
  if (!raw || raw.toUpperCase() === 'TBD') {
    return { isDueWithin48Hours: false, label: '' };
  }

  const nowMs = now.getTime();
  const cutoffMs = nowMs + FORTY_EIGHT_HOURS_MS;

  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const monthIndex = Number(dateOnlyMatch[2]) - 1;
    const day = Number(dateOnlyMatch[3]);

    const dueStart = new Date(year, monthIndex, day, 0, 0, 0, 0);
    const dueEnd = new Date(year, monthIndex, day, 23, 59, 59, 999);

    if (
      Number.isNaN(dueStart.getTime()) ||
      dueEnd.getTime() < nowMs ||
      dueStart.getTime() > cutoffMs
    ) {
      return { isDueWithin48Hours: false, label: '' };
    }

    const todayStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      0,
      0,
      0,
      0
    ).getTime();
    const dayDiff = Math.round((dueStart.getTime() - todayStart) / (24 * 60 * 60 * 1000));

    if (dayDiff === 0) {
      return { isDueWithin48Hours: true, label: 'Due today' };
    }
    if (dayDiff === 1) {
      return { isDueWithin48Hours: true, label: 'Due tomorrow' };
    }
    return { isDueWithin48Hours: true, label: 'Due within 48h' };
  }

  const parsedMs = new Date(raw).getTime();
  if (Number.isNaN(parsedMs) || parsedMs < nowMs || parsedMs > cutoffMs) {
    return { isDueWithin48Hours: false, label: '' };
  }

  const hoursLeft = Math.max(1, Math.ceil((parsedMs - nowMs) / (60 * 60 * 1000)));
  return {
    isDueWithin48Hours: true,
    label: hoursLeft <= 24 ? `Due in ${hoursLeft}h` : 'Due within 48h',
  };
}
