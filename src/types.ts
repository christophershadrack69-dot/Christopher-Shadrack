import type { Timestamp } from 'firebase/firestore';

export type TaskStatus = 'To Do' | 'In Progress' | 'Awaiting Feedback' | 'Completed';
export type NotifiableTaskStatus = 'In Progress' | 'Awaiting Feedback' | 'Completed';
export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type BusinessStatus = 'Active' | 'Onboarding' | 'Paused' | 'Archived';
export type MilestoneStatus = 'Planned' | 'In Progress' | 'At Risk' | 'Completed';
export type NeedType = 'Request' | 'Recurring Need' | 'Access & Assets' | 'SOP / Workflow';
export type NeedUrgency = 'Normal' | 'Priority' | 'Critical';
export type NeedStatus = 'Open' | 'Converted to Task' | 'Fulfilled' | 'Archived';
export type DeliveryMode = 'email_and_portal' | 'portal_only' | 'email_failed';

export type NavSection =
  | 'overview'
  | 'business'
  | 'tasks'
  | 'milestones'
  | 'needs'
  | 'gmail'
  | 'notifications'
  | 'automation';

export type WorkspaceMode = 'va' | 'client_portal';

export const BLUEPRINT_LIMITS = {
  idMax: 128,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  nameMax: 120,
  industryMax: 80,
  emailMax: 200,
  urlMax: 500,
  notesMax: 2000,
  titleMax: 180,
  milestoneTitleMax: 140,
  descriptionMax: 2000,
  milestoneDescMax: 1500,
  categoryMax: 60,
  dateMax: 30,
  feedbackMax: 1500,
  subjectMax: 240,
  messageBodyMax: 3000,
  deliveryDetailMax: 300,
  templateSubjectMax: 200,
  templateBodyMax: 2000,
} as const;

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase().slice(0, BLUEPRINT_LIMITS.emailMax);
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value * 100) / 100));
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoUrl?: string;
  rolePreference: 'va' | 'client';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Business {
  id: string;
  ownerId: string;
  name: string;
  industry: string;
  clientName: string;
  clientEmail: string;
  avatarUrl?: string;
  retainerHoursMonthly: number;
  hoursLoggedMonthly: number;
  status: BusinessStatus;
  summaryNotes?: string;
  autoNotifyOnProgress: boolean;
  autoNotifyOnFeedback: boolean;
  autoNotifyOnCompleted: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Task {
  id: string;
  businessId: string;
  businessName: string;
  ownerId: string;
  clientEmail: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  category: string;
  dueDate: string;
  estimatedHours: number;
  loggedHours: number;
  deliverableUrl?: string;
  clientFeedback?: string;
  lastNotifiedStatus?: string;
  milestoneId?: string;
  milestoneTitle?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Milestone {
  id: string;
  businessId: string;
  businessName: string;
  ownerId: string;
  clientEmail: string;
  title: string;
  description: string;
  startDate: string;
  targetDate: string;
  status: MilestoneStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ClientNeed {
  id: string;
  businessId: string;
  businessName: string;
  ownerId: string;
  clientEmail: string;
  title: string;
  details: string;
  needType: NeedType;
  urgency: NeedUrgency;
  status: NeedStatus;
  submittedBy: 'va' | 'client';
  resourceLink?: string;
  linkedTaskId?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface StatusNotification {
  id: string;
  businessId: string;
  businessName: string;
  taskId: string;
  taskTitle: string;
  ownerId: string;
  clientName: string;
  clientEmail: string;
  previousStatus: string;
  newStatus: NotifiableTaskStatus;
  subject: string;
  messageBody: string;
  deliveryMode: DeliveryMode;
  deliveryDetail: string;
  clientRead: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AutomationRuleSettings {
  ownerId: string;
  senderName: string;
  notifyOnInProgress: boolean;
  notifyOnAwaitingFeedback: boolean;
  notifyOnCompleted: boolean;
  inProgressSubject: string;
  inProgressBody: string;
  awaitingFeedbackSubject: string;
  awaitingFeedbackBody: string;
  completedSubject: string;
  completedBody: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}
