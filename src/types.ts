import type { Timestamp } from 'firebase/firestore';

export type ThemeMode = 'light' | 'dark';

export type TaskStatus =
  | 'To Do'
  | 'In Progress'
  | 'Awaiting Feedback'
  | 'Completed'
  | 'Archive';
export type NotifiableTaskStatus = 'In Progress' | 'Awaiting Feedback' | 'Completed';
export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type BusinessStatus = 'Active' | 'Onboarding' | 'Paused' | 'Archived';
export type MilestoneStatus = 'Planned' | 'In Progress' | 'At Risk' | 'Completed';
export type NeedType = 'Request' | 'Recurring Need' | 'Access & Assets' | 'SOP / Workflow';
export type NeedUrgency = 'Normal' | 'Priority' | 'Critical';
export type NeedStatus = 'Open' | 'Converted to Task' | 'Fulfilled' | 'Archived';
export type DeliveryMode = 'email_and_portal' | 'portal_only' | 'email_failed';

export type BillingCycle = 'monthly' | 'per_task' | 'per_hour';
export type ServiceTier = 'Basic' | 'Standard' | 'Premium' | 'Custom';
export type MeetingType =
  | 'Consultation'
  | 'Kickoff Call'
  | 'Weekly Sync'
  | 'Strategy Review';
export type AppointmentStatus =
  | 'Requested'
  | 'Confirmed'
  | 'Rescheduled'
  | 'Completed'
  | 'Cancelled';
export type CurrencyCode = 'USD' | 'KES';
export type PaymentMethod = 'M-Pesa' | 'Card' | 'Bank Transfer';
export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';

export type NavSection =
  | 'overview'
  | 'super_admin'
  | 'business'
  | 'tasks'
  | 'milestones'
  | 'needs'
  | 'appointments'
  | 'calendar'
  | 'services'
  | 'payments'
  | 'messages'
  | 'whatsapp'
  | 'metricool'
  | 'social'
  | 'docs'
  | 'sheets'
  | 'gmail'
  | 'notifications'
  | 'automation'
  | 'backups'
  | 'va_assistants'
  | 'ecommerce';

export type WorkspaceMode = 'va' | 'client_portal';

export const SUPER_ADMIN_EMAIL = 'christophershadrack69@gmail.com';

export function isBootstrappedSuperAdminEmail(email?: string | null): boolean {
  return Boolean(email && email.trim().toLowerCase() === SUPER_ADMIN_EMAIL);
}

export type AdminRoleType = 'super_admin';

export interface AdminRoleRecord {
  uid: string;
  email: string;
  displayName: string;
  role: AdminRoleType;
  isActive: boolean;
  grantedByUid: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export const BLUEPRINT_LIMITS = {
  idMax: 128,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  nameMax: 120,
  industryMax: 80,
  emailMax: 200,
  urlMax: 500,
  notesMax: 2000,
  titleMax: 180,
  appointmentTitleMax: 160,
  milestoneTitleMax: 140,
  descriptionMax: 2000,
  serviceDescMax: 1500,
  milestoneDescMax: 1500,
  categoryMax: 60,
  dateMax: 30,
  timeMax: 20,
  feedbackMax: 1500,
  subjectMax: 240,
  messageBodyMax: 3000,
  deliveryDetailMax: 300,
  templateSubjectMax: 200,
  templateBodyMax: 2000,
  billingPeriodMax: 60,
  mpesaPhoneMax: 30,
  phoneMax: 40,
  bioMax: 500,
  referenceCodeMax: 120,
  paymentNotesMax: 500,
  attachmentLabelMax: 140,
  channelsMax: 200,
  platformMax: 60,
  cadenceMax: 80,
  accessMethodMax: 120,
  contentPillarsMax: 500,
  vaToolMax: 80,
  storeUrlMax: 500,
  syncSummaryMax: 500,
  currencyCodeMax: 10,
  accessLabelMax: 80,
  accessNotesMax: 500,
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

export function formatBillingCycleLabel(cycle?: BillingCycle): string {
  if (cycle === 'per_task') return 'per task';
  if (cycle === 'per_hour') return 'per hour';
  return 'monthly';
}

export function formatCurrencyAmount(amount: number, currency: CurrencyCode): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (currency === 'KES') {
    return `KES ${safe.toLocaleString('en-KE', { maximumFractionDigits: 0 })}`;
  }
  return `$${safe.toLocaleString('en-US', {
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatTaskStatusLabel(status: string): string {
  if (status === 'To Do' || status === 'To do') return 'To do';
  if (status === 'In Progress' || status === 'In progress') return 'In progress';
  if (status === 'Awaiting Feedback' || status === 'Waiting') return 'Waiting';
  if (status === 'Completed') return 'Completed';
  if (status === 'Archive') return 'Archive';
  return status;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoUrl?: string;
  rolePreference: 'va' | 'client';
  businessName?: string;
  contactEmail?: string;
  phone?: string;
  location?: string;
  website?: string;
  bio?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type MetricoolStatus = 'Connected' | 'Needs Setup' | 'Paused';

export interface Business {
  id: string;
  ownerId: string;
  name: string;
  industry: string;
  clientName: string;
  clientEmail: string;
  clientWhatsapp?: string;
  vaWhatsapp?: string;
  metricoolUrl?: string;
  metricoolBrandName?: string;
  metricoolChannels?: string;
  metricoolStatus?: MetricoolStatus;
  avatarUrl?: string;
  retainerHoursMonthly: number;
  hoursLoggedMonthly: number;
  status: BusinessStatus;
  summaryNotes?: string;
  autoNotifyOnProgress: boolean;
  autoNotifyOnFeedback: boolean;
  autoNotifyOnCompleted: boolean;
  selectedServiceId?: string;
  selectedServiceName?: string;
  billingCycle?: BillingCycle;
  billingCurrency?: CurrencyCode;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type SocialAccountStatus =
  | 'Active'
  | 'Needs Access'
  | 'Audit Required'
  | 'Paused';

export interface SocialAccount {
  id: string;
  businessId: string;
  businessName: string;
  ownerId: string;
  clientEmail: string;
  platform: string;
  handle: string;
  profileUrl?: string;
  status: SocialAccountStatus;
  postingCadence?: string;
  followersCount: number;
  accessMethod?: string;
  contentPillars?: string;
  notes?: string;
  lastPostedDate?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ServicePackage {
  id: string;
  ownerId: string;
  name: string;
  tier: ServiceTier;
  description: string;
  features: string;
  priceUsd: number;
  priceKes: number;
  billingCycle: BillingCycle;
  includedHoursMonthly: number;
  isActive: boolean;
  isPopular?: boolean;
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
  dependentTaskId?: string;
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

export interface Appointment {
  id: string;
  businessId: string;
  businessName: string;
  ownerId: string;
  clientName: string;
  clientEmail: string;
  title: string;
  meetingType: MeetingType;
  scheduledDate: string;
  scheduledTime: string;
  durationMinutes: number;
  details: string;
  meetingLink?: string;
  status: AppointmentStatus;
  requestedBy: 'va' | 'client';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PaymentRecord {
  id: string;
  businessId: string;
  businessName: string;
  ownerId: string;
  clientName: string;
  clientEmail: string;
  serviceId?: string;
  serviceName: string;
  amount: number;
  currency: CurrencyCode;
  billingCycle: BillingCycle;
  billingPeriod: string;
  paymentMethod: PaymentMethod;
  mpesaPhone?: string;
  referenceCode: string;
  notes?: string;
  status: PaymentStatus;
  paidDate: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type MessageType = 'message' | 'deliverable';

export interface ClientMessage {
  id: string;
  businessId: string;
  businessName: string;
  ownerId: string;
  clientEmail: string;
  senderRole: 'va' | 'client';
  senderName: string;
  senderEmail: string;
  messageType: MessageType;
  body: string;
  attachmentUrl?: string;
  attachmentLabel?: string;
  taskId?: string;
  taskTitle?: string;
  readByRecipient: boolean;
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

export interface TimeEntry {
  id: string;
  businessId: string;
  businessName: string;
  taskId: string;
  taskTitle: string;
  ownerId: string;
  clientEmail: string;
  hours: number;
  loggedDate: string;
  source: 'timer' | 'manual' | 'seed';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type ClientBackupReason = 'manual_delete' | 'clear_all';

export type ClientChildCollectionName =
  | 'tasks'
  | 'milestones'
  | 'needs'
  | 'appointments'
  | 'payments'
  | 'messages'
  | 'notifications'
  | 'timeEntries'
  | 'socialAccounts'
  | 'vaWorkItems'
  | 'ecommerceStores'
  | 'accessChecklistItems';

export interface ClientBackupCounts {
  tasks: number;
  milestones: number;
  needs: number;
  appointments: number;
  payments: number;
  messages: number;
  notifications: number;
  timeEntries: number;
  socialAccounts?: number;
  vaWorkItems?: number;
  ecommerceStores?: number;
  accessChecklistItems?: number;
}

export interface ClientBackup {
  id: string;
  businessId: string;
  businessName: string;
  clientName: string;
  clientEmail: string;
  ownerId: string;
  deletedByUid: string;
  deletedByEmail: string;
  reason: ClientBackupReason;
  businessData: Record<string, unknown>;
  counts: ClientBackupCounts;
  totalRecords: number;
  restoredAt?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ClientBackupRecord {
  id: string;
  backupId: string;
  ownerId: string;
  businessId: string;
  collectionName: ClientChildCollectionName;
  docId: string;
  data: Record<string, unknown>;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type VaType =
  | 'admin'
  | 'social_media'
  | 'personal_brand'
  | 'customer_support'
  | 'ecommerce'
  | 'bookkeeping'
  | 'real_estate'
  | 'research';

export const VA_TYPE_IDS: readonly VaType[] = [
  'admin',
  'social_media',
  'personal_brand',
  'customer_support',
  'ecommerce',
  'bookkeeping',
  'real_estate',
  'research',
];

export const LEGACY_VA_TYPE_MAP: Record<string, VaType> = {
  calendar_inbox_management: 'admin',
  social_media_marketing: 'social_media',
  graphics_video_content: 'personal_brand',
  client_crm_followups: 'customer_support',
  ecommerce_management: 'ecommerce',
  finance_bookkeeping_admin: 'bookkeeping',
  website_seo_growth: 'research',
  research_sop_documentation: 'research',
};

export function isCurrentVaType(raw?: string | null): raw is VaType {
  return Boolean(raw && (VA_TYPE_IDS as readonly string[]).includes(raw));
}

export function normalizeVaType(raw?: string | null): VaType {
  if (isCurrentVaType(raw)) return raw;
  if (raw && raw in LEGACY_VA_TYPE_MAP) return LEGACY_VA_TYPE_MAP[raw];
  return 'admin';
}

export type VaWorkStatus =
  | 'Backlog'
  | 'Active'
  | 'Waiting Client'
  | 'Delivered'
  | 'Paused';

export type BusinessWorkspaceTab =
  | 'tasks'
  | 'timeline'
  | 'calendar'
  | 'needs'
  | 'appointments'
  | 'payments'
  | 'messages'
  | 'departments'
  | 'social'
  | 'ecommerce'
  | 'access'
  | 'docs'
  | 'sheets'
  | 'gmail'
  | 'updates';

export interface VaSpecialtyLink {
  label: string;
  section: NavSection;
  businessTab?: BusinessWorkspaceTab;
}

export const VA_SPECIALTIES: {
  id: VaType;
  label: string;
  description: string;
  defaultToolLabel: string;
  launchSection: NavSection;
  links: VaSpecialtyLink[];
}[] = [
  {
    id: 'admin',
    label: 'Admin',
    description: 'Inbox, Calendar, Files',
    defaultToolLabel: 'Gmail',
    launchSection: 'gmail',
    links: [
      { label: 'Gmail', section: 'gmail', businessTab: 'gmail' },
      { label: 'Calendar', section: 'calendar', businessTab: 'calendar' },
      { label: 'Docs', section: 'docs', businessTab: 'docs' },
    ],
  },
  {
    id: 'social_media',
    label: 'Social Media',
    description: 'Posts, Comments, DMs',
    defaultToolLabel: 'Social Accounts',
    launchSection: 'social',
    links: [
      { label: 'Social Accounts', section: 'social', businessTab: 'social' },
      { label: 'Metricool', section: 'metricool' },
    ],
  },
  {
    id: 'personal_brand',
    label: 'Personal Brand',
    description: 'Support for creators',
    defaultToolLabel: 'Deskline Workspace',
    launchSection: 'va_assistants',
    links: [],
  },
  {
    id: 'customer_support',
    label: 'Customer Support',
    description: 'Customer questions',
    defaultToolLabel: 'Deskline Workspace',
    launchSection: 'va_assistants',
    links: [],
  },
  {
    id: 'ecommerce',
    label: 'Ecommerce',
    description: 'Orders and Listings',
    defaultToolLabel: 'WooCommerce / Shopify',
    launchSection: 'ecommerce',
    links: [
      { label: 'WooCommerce / Shopify', section: 'ecommerce', businessTab: 'ecommerce' },
    ],
  },
  {
    id: 'bookkeeping',
    label: 'Bookkeeping',
    description: 'Invoices and Records',
    defaultToolLabel: 'Payments',
    launchSection: 'payments',
    links: [{ label: 'Payments', section: 'payments', businessTab: 'payments' }],
  },
  {
    id: 'real_estate',
    label: 'Real Estate',
    description: 'Listings and Leads',
    defaultToolLabel: 'Deskline Workspace',
    launchSection: 'va_assistants',
    links: [],
  },
  {
    id: 'research',
    label: 'Research',
    description: 'Data and Reports',
    defaultToolLabel: 'Docs',
    launchSection: 'docs',
    links: [{ label: 'Docs', section: 'docs', businessTab: 'docs' }],
  },
];

export interface VaWorkItem {
  id: string;
  businessId: string;
  businessName: string;
  ownerId: string;
  clientEmail: string;
  vaType: VaType;
  title: string;
  deliverableTool: string;
  status: VaWorkStatus;
  priority: TaskPriority;
  dueDate: string;
  notes?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type EcommercePlatform = 'woocommerce' | 'shopify';

export type EcommerceStoreStatus =
  | 'Connected'
  | 'Needs Credentials'
  | 'Setup Pending'
  | 'Paused';

export interface EcommerceStore {
  id: string;
  businessId: string;
  businessName: string;
  ownerId: string;
  clientEmail: string;
  platform: EcommercePlatform;
  storeName: string;
  storeUrl: string;
  adminEmail?: string;
  status: EcommerceStoreStatus;
  currency?: string;
  monthlyOrdersTarget?: number;
  lastSyncAt?: string;
  lastSyncSummary?: string;
  notes?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type AccessChecklistChannel =
  | 'Instagram'
  | 'Facebook'
  | 'Gmail'
  | 'Metricool'
  | 'Website'
  | 'Other';

export type AccessChecklistStatus = 'Received' | 'Pending';

export interface AccessChecklistItem {
  id: string;
  businessId: string;
  businessName: string;
  ownerId: string;
  clientEmail: string;
  channel: AccessChecklistChannel;
  label: string;
  status: AccessChecklistStatus;
  accessMethod?: string;
  notes?: string;
  receivedDate?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

