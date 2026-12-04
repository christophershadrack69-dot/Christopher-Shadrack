import type { Milestone, MilestoneStatus, Task } from '../types';

export function computeMilestoneProgress(
  milestone: Milestone,
  allTasks: Task[]
): {
  linkedTasks: Task[];
  completedCount: number;
  percent: number;
  derivedStatus: MilestoneStatus;
} {
  const linkedTasks = allTasks.filter(
    (t) => t.milestoneId === milestone.id && t.status !== 'Archive'
  );
  if (linkedTasks.length === 0) {
    return {
      linkedTasks,
      completedCount: 0,
      percent: milestone.status === 'Completed' ? 100 : 0,
      derivedStatus: milestone.status,
    };
  }

  const completedCount = linkedTasks.filter((t) => t.status === 'Completed').length;
  const percent = Math.round((completedCount / linkedTasks.length) * 100);

  let derivedStatus: MilestoneStatus = milestone.status;
  if (completedCount === linkedTasks.length) {
    derivedStatus = 'Completed';
  } else if (milestone.status === 'At Risk') {
    derivedStatus = 'At Risk';
  } else if (
    completedCount > 0 ||
    linkedTasks.some((t) => t.status === 'In Progress' || t.status === 'Awaiting Feedback')
  ) {
    derivedStatus = 'In Progress';
  } else {
    derivedStatus = 'Planned';
  }

  return { linkedTasks, completedCount, percent, derivedStatus };
}
