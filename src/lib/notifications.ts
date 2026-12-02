import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  BLUEPRINT_LIMITS,
  formatTaskStatusLabel,
  normalizeEmail,
  sanitizeText,
  type AutomationRuleSettings,
  type Business,
  type DeliveryMode,
  type NotifiableTaskStatus,
  type StatusNotification,
  type Task,
  type TaskStatus,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

export const NOTIFIABLE_STATUSES: NotifiableTaskStatus[] = [
  'In Progress',
  'Awaiting Feedback',
  'Completed',
];

export function isNotifiableStatus(status: TaskStatus): status is NotifiableTaskStatus {
  return (
    status === 'In Progress' ||
    status === 'Awaiting Feedback' ||
    status === 'Completed'
  );
}

export function getDefaultAutomationSettings(
  ownerId: string,
  senderName = 'Deskline Operations'
): Omit<AutomationRuleSettings, 'createdAt' | 'updatedAt'> {
  return {
    ownerId,
    senderName: sanitizeText(senderName, BLUEPRINT_LIMITS.nameMax) || 'Deskline Operations',
    notifyOnInProgress: true,
    notifyOnAwaitingFeedback: true,
    notifyOnCompleted: true,
    inProgressSubject: '[{{businessName}}] Started: {{taskTitle}}',
    inProgressBody:
      'Hi {{clientName}},\n\nWork has officially started on "{{taskTitle}}" for {{businessName}}.\n\nYou can follow live task updates and milestone progress anytime in your shared client portal:\n{{portalUrl}}\n\nBest,\n{{senderName}}',
    awaitingFeedbackSubject: '[{{businessName}}] Ready for Review: {{taskTitle}}',
    awaitingFeedbackBody:
      'Hi {{clientName}},\n\n"{{taskTitle}}" is now Waiting. Please review the latest deliverable and leave your approval or notes in your shared client portal:\n{{portalUrl}}\n\nBest,\n{{senderName}}',
    completedSubject: '[{{businessName}}] Completed: {{taskTitle}}',
    completedBody:
      'Hi {{clientName}},\n\n"{{taskTitle}}" has been marked Completed and your project milestone progress has been updated automatically.\n\nView the final status and timeline in your shared client portal:\n{{portalUrl}}\n\nBest,\n{{senderName}}',
  };
}

function interpolateTemplate(
  template: string,
  vars: Record<string, string>
): string {
  return Object.entries(vars).reduce((acc, [key, val]) => {
    return acc.replaceAll(`{{${key}}}`, val);
  }, template);
}

export function shouldTriggerAutomatedNotification(
  newStatus: NotifiableTaskStatus,
  business: Business,
  settings: AutomationRuleSettings | null
): boolean {
  const globalRules = settings ?? getDefaultAutomationSettings(business.ownerId);
  if (newStatus === 'In Progress') {
    return globalRules.notifyOnInProgress && business.autoNotifyOnProgress;
  }
  if (newStatus === 'Awaiting Feedback') {
    return globalRules.notifyOnAwaitingFeedback && business.autoNotifyOnFeedback;
  }
  if (newStatus === 'Completed') {
    return globalRules.notifyOnCompleted && business.autoNotifyOnCompleted;
  }
  return false;
}

export interface DispatchNotificationResult {
  notification: StatusNotification;
  emailDispatched: boolean;
  deliveryDetail: string;
}

export async function triggerTaskStatusNotification(params: {
  task: Task;
  business: Business;
  previousStatus: TaskStatus | 'New Task';
  newStatus: NotifiableTaskStatus;
  settings: AutomationRuleSettings | null;
  portalUrl: string;
}): Promise<DispatchNotificationResult> {
  const { task, business, previousStatus, newStatus, settings, portalUrl } = params;
  const effectiveSettings = settings ?? getDefaultAutomationSettings(business.ownerId);

  let subjectTpl = effectiveSettings.inProgressSubject;
  let bodyTpl = effectiveSettings.inProgressBody;

  if (newStatus === 'Awaiting Feedback') {
    subjectTpl = effectiveSettings.awaitingFeedbackSubject;
    bodyTpl = effectiveSettings.awaitingFeedbackBody;
  } else if (newStatus === 'Completed') {
    subjectTpl = effectiveSettings.completedSubject;
    bodyTpl = effectiveSettings.completedBody;
  }

  const vars: Record<string, string> = {
    clientName: business.clientName,
    businessName: business.name,
    taskTitle: task.title,
    status: formatTaskStatusLabel(newStatus),
    previousStatus:
      previousStatus === 'New Task'
        ? 'New Task'
        : formatTaskStatusLabel(previousStatus),
    senderName: effectiveSettings.senderName,
    portalUrl,
    notes: task.deliverableUrl ? `Deliverable: ${task.deliverableUrl}` : '',
  };

  const subject = sanitizeText(
    interpolateTemplate(subjectTpl, vars),
    BLUEPRINT_LIMITS.subjectMax
  );
  const messageBody = sanitizeText(
    interpolateTemplate(bodyTpl, vars),
    BLUEPRINT_LIMITS.messageBodyMax
  );

  let deliveryMode: DeliveryMode = 'portal_only';
  let deliveryDetail =
    'Status update delivered to Shared Client Portal.';
  let emailDispatched = false;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch('/api/notifications/send-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        to: normalizeEmail(business.clientEmail),
        clientName: business.clientName,
        businessName: business.name,
        taskTitle: task.title,
        previousStatus,
        newStatus,
        subject,
        messageBody,
        senderName: effectiveSettings.senderName,
        portalUrl,
      }),
    });

    if (response.ok) {
      const data = (await response.json()) as {
        dispatched?: boolean;
        mode?: DeliveryMode;
        reason?: string;
      };
      emailDispatched = Boolean(data.dispatched);
      if (data.mode === 'email_and_portal' || data.mode === 'portal_only' || data.mode === 'email_failed') {
        deliveryMode = data.mode;
      }
      if (data.reason) {
        deliveryDetail = sanitizeText(data.reason, BLUEPRINT_LIMITS.deliveryDetailMax);
      }
    } else {
      deliveryMode = 'portal_only';
      deliveryDetail = 'Published to Shared Client Portal (email service unavailable).';
    }
  } catch {
    deliveryMode = 'portal_only';
    deliveryDetail = 'Published to Shared Client Portal (SMTP request timed out or unreachable).';
  } finally {
    window.clearTimeout(timeoutId);
  }

  const notificationId = `notif_${crypto.randomUUID().replace(/-/g, '')}`;
  const notifPath = `notifications/${notificationId}`;
  const payload = {
    id: notificationId,
    businessId: business.id,
    businessName: sanitizeText(business.name, BLUEPRINT_LIMITS.nameMax),
    taskId: task.id,
    taskTitle: sanitizeText(task.title, BLUEPRINT_LIMITS.titleMax),
    ownerId: business.ownerId,
    clientName: sanitizeText(business.clientName, BLUEPRINT_LIMITS.nameMax),
    clientEmail: normalizeEmail(business.clientEmail),
    previousStatus: sanitizeText(previousStatus, 40),
    newStatus,
    subject,
    messageBody,
    deliveryMode,
    deliveryDetail,
    clientRead: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'notifications', notificationId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, notifPath);
  }

  const notification: StatusNotification = {
    id: notificationId,
    businessId: business.id,
    businessName: payload.businessName,
    taskId: task.id,
    taskTitle: payload.taskTitle,
    ownerId: business.ownerId,
    clientName: payload.clientName,
    clientEmail: payload.clientEmail,
    previousStatus: payload.previousStatus,
    newStatus,
    subject,
    messageBody,
    deliveryMode,
    deliveryDetail,
    clientRead: false,
  };

  return { notification, emailDispatched, deliveryDetail };
}
