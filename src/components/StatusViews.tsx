import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Circle,
  Clock,
  Eye,
  Mail,
  ShieldAlert,
} from 'lucide-react';
import type {
  BusinessStatus,
  MilestoneStatus,
  NeedUrgency,
  TaskPriority,
  TaskStatus,
} from '../types';

export function TaskStatusLabel({ status }: { status: TaskStatus }) {
  if (status === 'Archive') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 whitespace-nowrap">
        <Archive className="w-3.5 h-3.5 shrink-0" />
        <span>Archive</span>
      </span>
    );
  }
  if (status === 'Completed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>Completed</span>
      </span>
    );
  }
  if (status === 'Awaiting Feedback') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
        <Eye className="w-3.5 h-3.5 shrink-0" />
        <span>Awaiting Feedback</span>
      </span>
    );
  }
  if (status === 'In Progress') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>In Progress</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap">
      <Circle className="w-3.5 h-3.5 shrink-0" />
      <span>To Do</span>
    </span>
  );
}

export function PriorityText({ priority }: { priority: TaskPriority }) {
  if (priority === 'Urgent') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700 whitespace-nowrap">
        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
        <span>Urgent</span>
      </span>
    );
  }
  if (priority === 'High') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 whitespace-nowrap">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>High</span>
      </span>
    );
  }
  return (
    <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
      {priority}
    </span>
  );
}

export function MilestoneStatusText({ status }: { status: MilestoneStatus }) {
  if (status === 'Completed') {
    return <span className="text-xs font-medium text-emerald-700 whitespace-nowrap">Completed</span>;
  }
  if (status === 'At Risk') {
    return <span className="text-xs font-medium text-red-700 whitespace-nowrap">At Risk</span>;
  }
  if (status === 'In Progress') {
    return <span className="text-xs font-medium text-blue-700 whitespace-nowrap">In Progress</span>;
  }
  return <span className="text-xs font-medium text-slate-600 whitespace-nowrap">Planned</span>;
}

export function BusinessStatusText({ status }: { status: BusinessStatus }) {
  if (status === 'Active') {
    return <span className="text-xs font-medium text-emerald-700 whitespace-nowrap">Active</span>;
  }
  if (status === 'Onboarding') {
    return <span className="text-xs font-medium text-blue-700 whitespace-nowrap">Onboarding</span>;
  }
  if (status === 'Paused') {
    return <span className="text-xs font-medium text-amber-700 whitespace-nowrap">Paused</span>;
  }
  return <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Archived</span>;
}

export function NeedUrgencyText({ urgency }: { urgency: NeedUrgency }) {
  if (urgency === 'Critical') {
    return <span className="text-xs font-medium text-red-700 whitespace-nowrap">Critical</span>;
  }
  if (urgency === 'Priority') {
    return <span className="text-xs font-medium text-amber-700 whitespace-nowrap">Priority</span>;
  }
  return <span className="text-xs font-medium text-slate-600 whitespace-nowrap">Normal</span>;
}

export function DeliveryChannelText({
  mode,
}: {
  mode: 'email_and_portal' | 'portal_only' | 'email_failed';
}) {
  if (mode === 'email_and_portal') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
        <Mail className="w-3.5 h-3.5 shrink-0" />
        <span>Email + Portal</span>
      </span>
    );
  }
  if (mode === 'email_failed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 whitespace-nowrap">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>Portal (Email Error)</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 whitespace-nowrap">
      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
      <span>Live Portal Update</span>
    </span>
  );
}
