import { AlertTriangle, Calendar, CheckCircle2, ChevronDown, ChevronRight, Link2, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Milestone, MilestoneStatus, Task, TaskStatus } from '../types';
import { MilestoneStatusText, TaskStatusLabel } from './StatusViews';
import { TaskTimerButton, type ActiveTaskTimer } from './TaskTimerButton';

interface TimelineMilestonesProps {
  milestones: Milestone[];
  tasks: Task[];
  readOnly?: boolean;
  activeTimer?: ActiveTaskTimer | null;
  timerNowMs?: number;
  timerSavingId?: string | null;
  onAddMilestone?: () => void;
  onEditMilestone?: (milestone: Milestone) => void;
  onTaskStatusChange?: (task: Task, nextStatus: TaskStatus) => void;
  onEditTask?: (task: Task) => void;
  onStartTimer?: (task: Task) => void;
  onStopTimer?: () => void;
}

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

function parseDateMs(dateStr: string): number {
  const ms = Date.parse(dateStr);
  return Number.isFinite(ms) ? ms : Date.now();
}

export function TimelineMilestones({
  milestones,
  tasks,
  readOnly = false,
  activeTimer = null,
  timerNowMs = 0,
  timerSavingId = null,
  onAddMilestone,
  onEditMilestone,
  onTaskStatusChange,
  onEditTask,
  onStartTimer,
  onStopTimer,
}: TimelineMilestonesProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const timelineBounds = useMemo(() => {
    if (milestones.length === 0) {
      const now = Date.now();
      return { minMs: now, maxMs: now + 30 * 86400000, spanMs: 30 * 86400000 };
    }
    const starts = milestones.map((m) => parseDateMs(m.startDate || m.targetDate));
    const ends = milestones.map((m) => parseDateMs(m.targetDate || m.startDate));
    const minMs = Math.min(...starts);
    const maxMs = Math.max(...ends, minMs + 7 * 86400000);
    return { minMs, maxMs, spanMs: Math.max(86400000, maxMs - minMs) };
  }, [milestones]);

  if (milestones.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
        <Calendar className="w-8 h-8 text-slate-400 mx-auto" />
        <h3 className="mt-3 text-sm font-semibold text-slate-900">
          No Project Milestones Yet
        </h3>
        <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">
          {readOnly
            ? 'Project milestones and delivery timelines will appear here as soon as your virtual assistant publishes the roadmap.'
            : 'Group tasks into milestone phases with target dates so progress updates automatically as items are marked complete.'}
        </p>
        {!readOnly && onAddMilestone && (
          <button
            type="button"
            onClick={onAddMilestone}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Create First Milestone
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Project Timeline & Milestones
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Completion percentages update automatically as linked tasks reach Completed status
          </p>
        </div>
        {!readOnly && onAddMilestone && (
          <button
            type="button"
            onClick={onAddMilestone}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            New Milestone
          </button>
        )}
      </div>

      <div className="divide-y divide-slate-200">
        {milestones.map((milestone) => {
          const { linkedTasks, completedCount, percent, derivedStatus } =
            computeMilestoneProgress(milestone, tasks);
          const isExpanded = Boolean(expandedIds[milestone.id]);

          const startMs = parseDateMs(milestone.startDate || milestone.targetDate);
          const endMs = Math.max(startMs + 86400000, parseDateMs(milestone.targetDate));
          const leftPct = Math.max(
            0,
            Math.min(85, ((startMs - timelineBounds.minMs) / timelineBounds.spanMs) * 100)
          );
          const widthPct = Math.max(
            12,
            Math.min(100 - leftPct, ((endMs - startMs) / timelineBounds.spanMs) * 100)
          );

          return (
            <div key={milestone.id} className="p-5 hover:bg-slate-50/50 transition-colors">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                <div className="lg:col-span-5 min-w-0">
                  <div className="flex items-start gap-2.5">
                    <button
                      type="button"
                      onClick={() => toggleExpand(milestone.id)}
                      className="mt-0.5 p-1 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100 transition-colors shrink-0"
                      aria-label={isExpanded ? 'Collapse milestone tasks' : 'Expand milestone tasks'}
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() =>
                            !readOnly && onEditMilestone
                              ? onEditMilestone(milestone)
                              : toggleExpand(milestone.id)
                          }
                          className="text-sm font-semibold text-slate-900 hover:text-blue-700 text-left truncate"
                        >
                          {milestone.title}
                        </button>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                        <span>{milestone.businessName}</span>
                        <span aria-hidden="true">·</span>
                        <MilestoneStatusText status={derivedStatus} />
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {completedCount}/{linkedTasks.length} tasks done
                        </span>
                      </div>
                      {milestone.description && (
                        <p className="mt-1.5 text-xs text-slate-600 line-clamp-2">
                          {milestone.description}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <div className="flex items-center justify-between text-xs text-slate-500 font-mono tabular-nums mb-1.5">
                    <span>{milestone.startDate || 'Start TBD'}</span>
                    <span>Target {milestone.targetDate || 'TBD'}</span>
                  </div>
                  <div className="h-6 bg-slate-100 rounded border border-slate-200 relative overflow-hidden">
                    <div
                      className="absolute top-0.5 bottom-0.5 rounded-sm bg-slate-200 overflow-hidden"
                      style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    >
                      <div
                        className={`h-full transition-all duration-300 ${
                          derivedStatus === 'Completed'
                            ? 'bg-emerald-600'
                            : derivedStatus === 'At Risk'
                              ? 'bg-amber-600'
                              : 'bg-blue-700'
                        }`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-2 flex items-center lg:justify-end gap-3">
                  <div className="text-right">
                    <div className="text-sm font-semibold text-slate-900 font-mono tabular-nums">
                      {percent}%
                    </div>
                    <div className="text-xs text-slate-500">Progress</div>
                  </div>
                  {!readOnly && onEditMilestone && (
                    <button
                      type="button"
                      onClick={() => onEditMilestone(milestone)}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded hover:bg-white transition-colors whitespace-nowrap"
                    >
                      Edit
                    </button>
                  )}
                </div>
              </div>

              {isExpanded && (
                <div className="mt-4 ml-7 border-t border-slate-200 pt-3">
                  {linkedTasks.length === 0 ? (
                    <p className="text-xs text-slate-500 py-2">
                      No tasks linked to this milestone yet. Assign tasks to this milestone to track live completion.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {linkedTasks.map((task) => {
                        const depTask = task.dependentTaskId
                          ? tasks.find((t) => t.id === task.dependentTaskId)
                          : undefined;
                        const isBlockedByTodo = Boolean(
                          depTask && depTask.status === 'To Do'
                        );
                        const isActiveWarning = Boolean(
                          depTask &&
                            task.status === 'In Progress' &&
                            depTask.status === 'To Do'
                        );
                        return (
                        <div
                          key={task.id}
                          className="py-2.5 flex items-center justify-between gap-4 text-xs"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2.5">
                              <CheckCircle2
                                className={`w-4 h-4 shrink-0 ${
                                  task.status === 'Completed'
                                    ? 'text-emerald-600'
                                    : 'text-slate-300'
                                }`}
                              />
                              <button
                                type="button"
                                onClick={() => onEditTask && onEditTask(task)}
                                className={`truncate text-left font-medium ${
                                  task.status === 'Completed'
                                    ? 'text-slate-500 line-through'
                                    : 'text-slate-800 hover:text-blue-700'
                                }`}
                              >
                                {task.title}
                              </button>
                            </div>
                            {depTask && (
                              <div
                                className={`mt-0.5 ml-6.5 flex items-center gap-1 text-xs ${
                                  isActiveWarning
                                    ? 'text-amber-800 font-semibold'
                                    : isBlockedByTodo
                                      ? 'text-amber-700 font-medium'
                                      : 'text-slate-500'
                                }`}
                              >
                                {isBlockedByTodo ? (
                                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                ) : (
                                  <Link2 className="w-3.5 h-3.5 shrink-0" />
                                )}
                                <span className="truncate">
                                  {isActiveWarning
                                    ? `Warning: Depends on "${depTask.title}" (To Do)`
                                    : isBlockedByTodo
                                      ? `Blocked by "${depTask.title}" (To Do)`
                                      : `Depends on: ${depTask.title}`}
                                </span>
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="font-mono tabular-nums text-slate-500 hidden sm:inline">
                              {task.loggedHours}h · Due {task.dueDate || 'TBD'}
                            </span>
                            {!readOnly && onStartTimer && onStopTimer && (
                              <TaskTimerButton
                                isRunning={activeTimer?.taskId === task.id}
                                isSaving={timerSavingId === task.id}
                                elapsedMs={
                                  activeTimer?.taskId === task.id
                                    ? Math.max(0, timerNowMs - activeTimer.startedAtMs)
                                    : 0
                                }
                                taskTitle={task.title}
                                onStart={() => onStartTimer(task)}
                                onStop={onStopTimer}
                              />
                            )}
                            {!readOnly && onTaskStatusChange ? (
                              <select
                                value={task.status}
                                onChange={(e) =>
                                  onTaskStatusChange(task, e.target.value as TaskStatus)
                                }
                                aria-label={`Status for ${task.title}`}
                                className="text-xs border border-slate-200 rounded px-2 py-1 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
                              >
                                <option value="To Do">To Do</option>
                                <option value="In Progress">In Progress</option>
                                <option value="Awaiting Feedback">Awaiting Feedback</option>
                                <option value="Completed">Completed</option>
                                <option value="Archive">Archive</option>
                              </select>
                            ) : (
                              <TaskStatusLabel status={task.status} />
                            )}
                          </div>
                        </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
