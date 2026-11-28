import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  ExternalLink,
  MessageSquarePlus,
  Send,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  Business,
  ClientNeed,
  Milestone,
  NeedType,
  NeedUrgency,
  StatusNotification,
  Task,
} from '../types';
import { Avatar } from './Avatar';
import {
  DeliveryChannelText,
  NeedUrgencyText,
  PriorityText,
  TaskStatusLabel,
} from './StatusViews';
import { computeMilestoneProgress, TimelineMilestones } from './TimelineMilestones';

interface ClientPortalViewProps {
  business: Business;
  tasks: Task[];
  milestones: Milestone[];
  needs: ClientNeed[];
  notifications: StatusNotification[];
  isPreviewMode: boolean;
  onExitPreview?: () => void;
  onSubmitClientNeed: (payload: {
    business: Business;
    title: string;
    details: string;
    needType: NeedType;
    urgency: NeedUrgency;
    resourceLink: string;
  }) => Promise<void>;
  onSubmitTaskFeedback: (
    task: Task,
    feedback: string,
    nextStatus: 'Completed' | 'In Progress' | 'Awaiting Feedback'
  ) => Promise<void>;
  onMarkNotificationRead: (notification: StatusNotification) => Promise<void>;
  onInspectNotification: (notification: StatusNotification) => void;
}

export function ClientPortalView({
  business,
  tasks,
  milestones,
  needs,
  notifications,
  isPreviewMode,
  onExitPreview,
  onSubmitClientNeed,
  onSubmitTaskFeedback,
  onMarkNotificationRead,
  onInspectNotification,
}: ClientPortalViewProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'timeline' | 'needs' | 'updates'>(
    'overview'
  );
  const [needTitle, setNeedTitle] = useState('');
  const [needDetails, setNeedDetails] = useState('');
  const [needType, setNeedType] = useState<NeedType>('Request');
  const [needUrgency, setNeedUrgency] = useState<NeedUrgency>('Normal');
  const [needLink, setNeedLink] = useState('');
  const [submittingNeed, setSubmittingNeed] = useState(false);
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<string, string>>({});
  const [submittingTaskId, setSubmittingTaskId] = useState<string | null>(null);

  const bizTasks = useMemo(
    () =>
      tasks.filter(
        (t) => t.businessId === business.id && t.status !== 'Archive'
      ),
    [tasks, business.id]
  );
  const bizMilestones = useMemo(
    () => milestones.filter((m) => m.businessId === business.id),
    [milestones, business.id]
  );
  const bizNeeds = useMemo(
    () => needs.filter((n) => n.businessId === business.id),
    [needs, business.id]
  );
  const bizNotifications = useMemo(
    () => notifications.filter((n) => n.businessId === business.id),
    [notifications, business.id]
  );

  const awaitingFeedbackTasks = bizTasks.filter(
    (t) => t.status === 'Awaiting Feedback'
  );
  const ongoingTasks = bizTasks.filter((t) => t.status !== 'Completed');
  const completedTasksCount = bizTasks.filter((t) => t.status === 'Completed').length;
  const completedMilestonesCount = bizMilestones.filter(
    (m) => computeMilestoneProgress(m, bizTasks).derivedStatus === 'Completed'
  ).length;
  const unreadCount = bizNotifications.filter((n) => !n.clientRead).length;

  const retainerPercent =
    business.retainerHoursMonthly > 0
      ? Math.min(
          100,
          Math.round((business.hoursLoggedMonthly / business.retainerHoursMonthly) * 100)
        )
      : 0;

  const handleNeedSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!needTitle.trim() || submittingNeed) return;
    setSubmittingNeed(true);
    try {
      await onSubmitClientNeed({
        business,
        title: needTitle,
        details: needDetails,
        needType,
        urgency: needUrgency,
        resourceLink: needLink,
      });
      setNeedTitle('');
      setNeedDetails('');
      setNeedLink('');
      setNeedUrgency('Normal');
    } finally {
      setSubmittingNeed(false);
    }
  };

  const handleFeedbackAction = async (
    task: Task,
    nextStatus: 'Completed' | 'In Progress'
  ) => {
    if (submittingTaskId) return;
    setSubmittingTaskId(task.id);
    try {
      const note =
        feedbackDrafts[task.id]?.trim() ||
        (nextStatus === 'Completed'
          ? 'Approved by client in Shared Portal.'
          : 'Revision requested by client.');
      await onSubmitTaskFeedback(task, note, nextStatus);
      setFeedbackDrafts((prev) => ({ ...prev, [task.id]: '' }));
    } finally {
      setSubmittingTaskId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar src={business.avatarUrl} name={business.name} size="md" />
            <div className="min-w-0">
              <h1 className="text-base font-bold text-slate-900 truncate">
                {business.name}
              </h1>
              <p className="text-xs text-slate-500 truncate">
                Private Client Portal · {business.clientName}
              </p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors ${
                activeTab === 'overview'
                  ? 'text-slate-900 border-b-2 border-blue-700'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('timeline')}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors ${
                activeTab === 'timeline'
                  ? 'text-slate-900 border-b-2 border-blue-700'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Timeline
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('needs')}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors ${
                activeTab === 'needs'
                  ? 'text-slate-900 border-b-2 border-blue-700'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Requests & Needs
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('updates')}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors ${
                activeTab === 'updates'
                  ? 'text-slate-900 border-b-2 border-blue-700'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Status Updates{unreadCount > 0 ? ` (${unreadCount})` : ''}
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {isPreviewMode && onExitPreview ? (
              <button
                type="button"
                onClick={onExitPreview}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Return to VA Console
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('needs')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                Submit Request
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-8">
        {/* 4-Column Summary KPI Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="text-xs font-medium text-slate-500">Ongoing Tasks</div>
            <div className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {ongoingTasks.length}
            </div>
            <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              {completedTasksCount} completed total
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="text-xs font-medium text-slate-500">Milestones</div>
            <div className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {completedMilestonesCount}/{bizMilestones.length}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Updates live as tasks finish
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="text-xs font-medium text-slate-500">Awaiting Your Review</div>
            <div className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {awaitingFeedbackTasks.length}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Deliverables ready for sign-off
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="text-xs font-medium text-slate-500">Monthly Retainer</div>
            <div className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {business.hoursLoggedMonthly} / {business.retainerHoursMonthly}h
            </div>
            <div className="mt-2 h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-700"
                style={{ width: `${retainerPercent}%` }}
              />
            </div>
          </div>
        </section>

        {/* Mobile Tab Selector */}
        <div className="flex md:hidden items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
          {(['overview', 'timeline', 'needs', 'updates'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                activeTab === tab
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              {tab === 'overview'
                ? 'Overview'
                : tab === 'timeline'
                  ? 'Timeline'
                  : tab === 'needs'
                    ? 'Requests'
                    : `Updates (${unreadCount})`}
            </button>
          ))}
        </div>

        {/* Review Action Queue (Visible in Overview when items are Awaiting Feedback) */}
        {activeTab === 'overview' && awaitingFeedbackTasks.length > 0 && (
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Ready for Your Review ({awaitingFeedbackTasks.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Approve deliverables to mark them completed, or send revision notes directly to your assistant
                </p>
              </div>
            </div>
            <div className="divide-y divide-slate-200">
              {awaitingFeedbackTasks.map((task) => (
                <div key={task.id} className="p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">{task.title}</h3>
                      <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                        <span>{task.category || 'Operations'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          Due {task.dueDate || 'TBD'}
                        </span>
                        {task.milestoneTitle && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{task.milestoneTitle}</span>
                          </>
                        )}
                      </div>
                      {task.description && (
                        <p className="mt-2 text-sm text-slate-600">{task.description}</p>
                      )}
                    </div>
                    {task.deliverableUrl && /^https?:\/\//i.test(task.deliverableUrl) && (
                      <a
                        href={task.deliverableUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors whitespace-nowrap shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Open Deliverable
                      </a>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 pt-1">
                    <input
                      type="text"
                      value={feedbackDrafts[task.id] ?? ''}
                      onChange={(e) =>
                        setFeedbackDrafts((prev) => ({
                          ...prev,
                          [task.id]: e.target.value,
                        }))
                      }
                      placeholder="Optional approval note or revision request..."
                      className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-md bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={submittingTaskId === task.id}
                        onClick={() => handleFeedbackAction(task, 'In Progress')}
                        className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap disabled:opacity-50"
                      >
                        Request Revision
                      </button>
                      <button
                        type="button"
                        disabled={submittingTaskId === task.id}
                        onClick={() => handleFeedbackAction(task, 'Completed')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors whitespace-nowrap disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve & Complete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Overview: Milestones + Tasks Grid */}
        {activeTab === 'overview' && (
          <>
            <TimelineMilestones
              milestones={bizMilestones}
              tasks={bizTasks}
              readOnly={true}
            />

            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    All Ongoing & Completed Tasks
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Live synced view of every active deliverable for {business.name}
                  </p>
                </div>
              </div>
              {bizTasks.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  No tasks have been logged for this business yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                        <th className="py-3 px-5">Task</th>
                        <th className="py-3 px-4">Milestone</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Priority</th>
                        <th className="py-3 px-4 text-right">Due Date</th>
                        <th className="py-3 px-5 text-right">Hours</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-sm">
                      {bizTasks.map((task) => (
                        <tr key={task.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3 px-5">
                            <div className="font-medium text-slate-900">{task.title}</div>
                            {task.clientFeedback && (
                              <div className="text-xs text-slate-500 mt-0.5">
                                Your note: {task.clientFeedback}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600">
                            {task.milestoneTitle || 'General Operations'}
                          </td>
                          <td className="py-3 px-4">
                            <TaskStatusLabel status={task.status} />
                          </td>
                          <td className="py-3 px-4">
                            <PriorityText priority={task.priority} />
                          </td>
                          <td className="py-3 px-4 text-right text-xs font-mono tabular-nums text-slate-600">
                            {task.dueDate || 'TBD'}
                          </td>
                          <td className="py-3 px-5 text-right text-xs font-mono tabular-nums text-slate-600">
                            {task.loggedHours}h
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === 'timeline' && (
          <TimelineMilestones
            milestones={bizMilestones}
            tasks={bizTasks}
            readOnly={true}
          />
        )}

        {activeTab === 'needs' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 h-fit">
              <h2 className="text-sm font-semibold text-slate-900">
                Submit a Need or Request
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Log anything your team needs handled. It appears in your assistant&apos;s intake queue immediately.
              </p>

              <form onSubmit={handleNeedSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    What do you need?
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={180}
                    value={needTitle}
                    onChange={(e) => setNeedTitle(e.target.value)}
                    placeholder="e.g., Prepare Q1 vendor renewal spreadsheet"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Category
                    </label>
                    <select
                      value={needType}
                      onChange={(e) => setNeedType(e.target.value as NeedType)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="Request">Request</option>
                      <option value="Recurring Need">Recurring Need</option>
                      <option value="Access & Assets">Access & Assets</option>
                      <option value="SOP / Workflow">SOP / Workflow</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Urgency
                    </label>
                    <select
                      value={needUrgency}
                      onChange={(e) => setNeedUrgency(e.target.value as NeedUrgency)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="Normal">Normal</option>
                      <option value="Priority">Priority</option>
                      <option value="Critical">Critical</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Details & Context
                  </label>
                  <textarea
                    rows={3}
                    maxLength={2000}
                    value={needDetails}
                    onChange={(e) => setNeedDetails(e.target.value)}
                    placeholder="Share context, target deadline, or instructions..."
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Reference Link (Optional)
                  </label>
                  <input
                    type="url"
                    maxLength={500}
                    value={needLink}
                    onChange={(e) => setNeedLink(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingNeed}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submittingNeed ? 'Sending...' : 'Send to Assistant'}
                </button>
              </form>
            </section>

            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200">
                <h2 className="text-sm font-semibold text-slate-900">
                  Your Active Requests & Requirements ({bizNeeds.length})
                </h2>
              </div>
              {bizNeeds.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  No requests logged yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {bizNeeds.map((need) => (
                    <div key={need.id} className="p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="text-sm font-semibold text-slate-900">
                            {need.title}
                          </h3>
                          <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                            <span>{need.needType}</span>
                            <span aria-hidden="true">·</span>
                            <NeedUrgencyText urgency={need.urgency} />
                            <span aria-hidden="true">·</span>
                            <span>Status: {need.status}</span>
                          </div>
                        </div>
                      </div>
                      {need.details && (
                        <p className="mt-2 text-sm text-slate-600">{need.details}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'updates' && (
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Automated Status Updates ({bizNotifications.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Triggered automatically whenever tasks move to In Progress, Awaiting Feedback, or Completed
                </p>
              </div>
            </div>

            {bizNotifications.length === 0 ? (
              <div className="p-10 text-center">
                <Bell className="w-7 h-7 text-slate-400 mx-auto" />
                <p className="mt-2 text-sm text-slate-500">
                  No automated status notifications have been sent yet.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {bizNotifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`p-5 transition-colors ${
                      notif.clientRead ? 'bg-white' : 'bg-blue-50/40'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                          <DeliveryChannelText mode={notif.deliveryMode} />
                          <span aria-hidden="true">·</span>
                          <span>
                            {notif.previousStatus} → {notif.newStatus}
                          </span>
                          {!notif.clientRead && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-blue-700">Unread</span>
                            </>
                          )}
                        </div>
                        <h3 className="mt-1 text-sm font-semibold text-slate-900">
                          {notif.subject}
                        </h3>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onInspectNotification(notif)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 bg-white hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
                        >
                          View Message
                        </button>
                        {!notif.clientRead && (
                          <button
                            type="button"
                            onClick={() => onMarkNotificationRead(notif)}
                            className="px-3 py-1.5 text-xs font-medium text-blue-700 border border-blue-200 bg-white hover:bg-blue-50 rounded-md transition-colors whitespace-nowrap"
                          >
                            Mark Read
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="mt-2 text-sm text-slate-600 line-clamp-2 whitespace-pre-line">
                      {notif.messageBody}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
