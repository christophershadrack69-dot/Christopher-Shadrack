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
  AppointmentStatus,
  BusinessStatus,
  MilestoneStatus,
  NeedUrgency,
  PaymentStatus,
  TaskPriority,
  TaskStatus,
} from '../types';

export function TaskStatusLabel({ status }: { status: TaskStatus }) {
  if (status === 'Archive') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
        <Archive className="w-3.5 h-3.5 shrink-0" />
        <span>Archive</span>
      </span>
    );
  }
  if (status === 'Completed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>Completed</span>
      </span>
    );
  }
  if (status === 'Awaiting Feedback') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
        <Eye className="w-3.5 h-3.5 shrink-0" />
        <span>Waiting</span>
      </span>
    );
  }
  if (status === 'In Progress') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>In progress</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
      <Circle className="w-3.5 h-3.5 shrink-0" />
      <span>To do</span>
    </span>
  );
}

export function PriorityText({ priority }: { priority: TaskPriority }) {
  if (priority === 'Urgent') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700 dark:text-red-400 whitespace-nowrap">
        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
        <span>Urgent</span>
      </span>
    );
  }
  if (priority === 'High') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>High</span>
      </span>
    );
  }
  return (
    <span className="text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
      {priority}
    </span>
  );
}

export function MilestoneStatusText({ status }: { status: MilestoneStatus }) {
  if (status === 'Completed') {
    return (
      <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
        Completed
      </span>
    );
  }
  if (status === 'At Risk') {
    return (
      <span className="text-xs font-medium text-red-700 dark:text-red-400 whitespace-nowrap">
        At Risk
      </span>
    );
  }
  if (status === 'In Progress') {
    return (
      <span className="text-xs font-medium text-blue-700 dark:text-blue-400 whitespace-nowrap">
        In progress
      </span>
    );
  }
  return (
    <span className="text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
      Planned
    </span>
  );
}

export function BusinessStatusText({ status }: { status: BusinessStatus }) {
  if (status === 'Active') {
    return (
      <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
        Active
      </span>
    );
  }
  if (status === 'Onboarding') {
    return (
      <span className="text-xs font-medium text-blue-700 dark:text-blue-400 whitespace-nowrap">
        Onboarding
      </span>
    );
  }
  if (status === 'Paused') {
    return (
      <span className="text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
        Paused
      </span>
    );
  }
  return (
    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
      Archived
    </span>
  );
}

export function NeedUrgencyText({ urgency }: { urgency: NeedUrgency }) {
  if (urgency === 'Critical') {
    return (
      <span className="text-xs font-medium text-red-700 dark:text-red-400 whitespace-nowrap">
        Critical
      </span>
    );
  }
  if (urgency === 'Priority') {
    return (
      <span className="text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
        Priority
      </span>
    );
  }
  return (
    <span className="text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
      Normal
    </span>
  );
}

export function AppointmentStatusText({ status }: { status: AppointmentStatus }) {
  if (status === 'Confirmed') {
    return (
      <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
        Confirmed
      </span>
    );
  }
  if (status === 'Requested' || status === 'Rescheduled') {
    return (
      <span className="text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
        {status}
      </span>
    );
  }
  if (status === 'Completed') {
    return (
      <span className="text-xs font-medium text-blue-700 dark:text-blue-400 whitespace-nowrap">
        Completed
      </span>
    );
  }
  return (
    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
      Cancelled
    </span>
  );
}

export function PaymentStatusText({ status }: { status: PaymentStatus }) {
  if (status === 'Paid') {
    return (
      <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
        Paid
      </span>
    );
  }
  if (status === 'Pending') {
    return (
      <span className="text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
        Pending
      </span>
    );
  }
  if (status === 'Failed') {
    return (
      <span className="text-xs font-medium text-red-700 dark:text-red-400 whitespace-nowrap">
        Failed
      </span>
    );
  }
  return (
    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
      Refunded
    </span>
  );
}

export function DeliveryChannelText({
  mode,
}: {
  mode: 'email_and_portal' | 'portal_only' | 'email_failed';
}) {
  if (mode === 'email_and_portal') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
        <Mail className="w-3.5 h-3.5 shrink-0" />
        <span>Email + Portal</span>
      </span>
    );
  }
  if (mode === 'email_failed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-400 whitespace-nowrap">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>Portal (Email Error)</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 whitespace-nowrap">
      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
      <span>Live Portal Update</span>
    </span>
  );
}
