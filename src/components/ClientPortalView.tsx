import {
  ArrowLeft,
  BarChart3,
  Bell,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  ListPlus,
  LogOut,
  MessageCircle,
  MessageSquare,
  Send,
  Share2,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { computeMilestoneProgress } from '../lib/milestones';
import { FIXED_SERVICE_PACKAGE_IDS } from '../lib/seedData';
import { buildWhatsappUrl } from '../lib/whatsapp';
import {
  formatBillingCycleLabel,
  formatCurrencyAmount,
  formatTaskStatusLabel,
  normalizeVaType,
  VA_SPECIALTIES,
  type AccessChecklistItem,
  type Appointment,
  type BillingCycle,
  type Business,
  type ClientMessage,
  type ClientNeed,
  type CurrencyCode,
  type MeetingType,
  type MessageType,
  type Milestone,
  type NeedType,
  type NeedUrgency,
  type PaymentMethod,
  type PaymentRecord,
  type ServicePackage,
  type SocialAccount,
  type StatusNotification,
  type Task,
  type TaskPriority,
  type ThemeMode,
  type VaType,
  type VaWorkItem,
} from '../types';
import { Avatar } from './Avatar';
import { LoadingFallback } from './LoadingFallback';
import {
  AppointmentStatusText,
  DeliveryChannelText,
  NeedUrgencyText,
  PaymentStatusText,
  PriorityText,
  TaskStatusLabel,
} from './StatusViews';
import { ThemeToggleButton } from './ThemeToggleButton';

const CalendarView = lazy(() =>
  import('./CalendarView').then((m) => ({ default: m.CalendarView }))
);
const ClientMessagesView = lazy(() =>
  import('./ClientMessagesView').then((m) => ({ default: m.ClientMessagesView }))
);
const TimelineMilestones = lazy(() =>
  import('./TimelineMilestones').then((m) => ({ default: m.TimelineMilestones }))
);

export type ClientPortalTab =
  | 'overview'
  | 'tasks'
  | 'timeline'
  | 'calendar'
  | 'appointments'
  | 'departments'
  | 'payments'
  | 'messages'
  | 'updates';

interface ClientPortalViewProps {
  business: Business;
  accessibleBusinesses?: Business[];
  signedInEmail?: string;
  onSwitchBusiness?: (biz: Business) => void;
  onSignOut?: () => Promise<void>;
  tasks: Task[];
  milestones: Milestone[];
  needs: ClientNeed[];
  notifications: StatusNotification[];
  messages: ClientMessage[];
  services: ServicePackage[];
  appointments: Appointment[];
  payments: PaymentRecord[];
  socialAccounts?: SocialAccount[];
  accessChecklistItems?: AccessChecklistItem[];
  vaWorkItems?: VaWorkItem[];
  theme: ThemeMode;
  onToggleTheme: () => void;
  isPreviewMode: boolean;
  onExitPreview?: () => void;
  onSendMessage: (payload: {
    businessId: string;
    body: string;
    messageType: MessageType;
    attachmentUrl: string;
    attachmentLabel: string;
    taskId: string;
  }) => Promise<void>;
  onMarkMessageRead: (msg: ClientMessage) => Promise<void>;
  onSubmitClientTask: (payload: {
    business: Business;
    title: string;
    description: string;
    priority: TaskPriority;
    category: string;
    dueDate: string;
    estimatedHours: number;
  }) => Promise<void>;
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
  onSelectServicePackage: (
    business: Business,
    service: ServicePackage
  ) => Promise<void>;
  onBookAppointment: (payload: {
    business: Business;
    title: string;
    meetingType: MeetingType;
    scheduledDate: string;
    scheduledTime: string;
    durationMinutes: number;
    details: string;
  }) => Promise<void>;
  onCancelAppointment: (appt: Appointment) => Promise<void>;
  onSubmitPayment: (payload: {
    business: Business;
    serviceId?: string;
    serviceName: string;
    amount: number;
    currency: CurrencyCode;
    billingCycle: BillingCycle;
    billingPeriod: string;
    paymentMethod: PaymentMethod;
    mpesaPhone: string;
    referenceCode: string;
    notes: string;
  }) => Promise<void>;
}

export function ClientPortalView({
  business,
  accessibleBusinesses = [],
  signedInEmail,
  onSwitchBusiness,
  onSignOut,
  tasks,
  milestones,
  needs,
  notifications,
  messages,
  services,
  appointments,
  payments,
  socialAccounts = [],
  accessChecklistItems = [],
  vaWorkItems = [],
  theme,
  onToggleTheme,
  isPreviewMode,
  onExitPreview,
  onSendMessage,
  onMarkMessageRead,
  onSubmitClientTask,
  onSubmitClientNeed,
  onSubmitTaskFeedback,
  onMarkNotificationRead,
  onInspectNotification,
  onSelectServicePackage,
  onBookAppointment,
  onCancelAppointment,
  onSubmitPayment,
}: ClientPortalViewProps) {
  const [activeTab, setActiveTab] = useState<ClientPortalTab>('overview');
  const [selectedDepartment, setSelectedDepartment] = useState<'all' | VaType>('all');

  // Client direct task submission form
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('Medium');
  const [taskCategory, setTaskCategory] = useState('Operations');
  const [taskDueDate, setTaskDueDate] = useState(
    new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10)
  );
  const [taskEstHours, setTaskEstHours] = useState('2');
  const [submittingTask, setSubmittingTask] = useState(false);

  // Client need/request form
  const [needTitle, setNeedTitle] = useState('');
  const [needDetails, setNeedDetails] = useState('');
  const [needType, setNeedType] = useState<NeedType>('Request');
  const [needUrgency, setNeedUrgency] = useState<NeedUrgency>('Normal');
  const [needLink, setNeedLink] = useState('');
  const [submittingNeed, setSubmittingNeed] = useState(false);

  // Deliverable feedback
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<string, string>>({});
  const [submittingFeedbackId, setSubmittingFeedbackId] = useState<string | null>(null);

  // Appointment booking form
  const [apptTitle, setApptTitle] = useState('');
  const [apptType, setApptType] = useState<MeetingType>('Consultation');
  const [apptDate, setApptDate] = useState(
    new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)
  );
  const [apptTime, setApptTime] = useState('10:00');
  const [apptDuration, setApptDuration] = useState('30');
  const [apptDetails, setApptDetails] = useState('');
  const [bookingAppt, setBookingAppt] = useState(false);

  // Service selection & payment submission
  const [switchingServiceId, setSwitchingServiceId] = useState<string | null>(null);
  const availableServices = useMemo(() => {
    const active = services.filter((s) => s.isActive);
    const ownerScoped = active.filter((s) => s.ownerId === business.ownerId);
    const pool = ownerScoped.length > 0 ? ownerScoped : active;
    const getTs = (ts?: { toMillis?: () => number }) => {
      if (!ts || typeof ts.toMillis !== 'function') return 0;
      try {
        return ts.toMillis();
      } catch {
        return 0;
      }
    };

    const standardByTier = new Map<string, ServicePackage>();
    const customPackages: ServicePackage[] = [];

    for (const svc of pool) {
      if (svc.tier === 'Basic' || svc.tier === 'Standard' || svc.tier === 'Premium') {
        const fixedId = FIXED_SERVICE_PACKAGE_IDS[svc.tier];
        const existing = standardByTier.get(svc.tier);
        if (!existing) {
          standardByTier.set(svc.tier, svc);
          continue;
        }
        const svcFixed = svc.id === fixedId ? 1 : 0;
        const existingFixed = existing.id === fixedId ? 1 : 0;
        if (
          svcFixed > existingFixed ||
          (svcFixed === existingFixed &&
            Math.max(getTs(svc.updatedAt), getTs(svc.createdAt)) >
              Math.max(getTs(existing.updatedAt), getTs(existing.createdAt)))
        ) {
          standardByTier.set(svc.tier, svc);
        }
      } else {
        customPackages.push(svc);
      }
    }

    return [...standardByTier.values(), ...customPackages].sort(
      (a, b) => a.priceUsd - b.priceUsd
    );
  }, [services, business.ownerId]);
  const currentService = useMemo(
    () =>
      availableServices.find((s) => s.id === business.selectedServiceId) ??
      services.find((s) => s.id === business.selectedServiceId) ??
      availableServices[0] ??
      null,
    [availableServices, services, business.selectedServiceId]
  );

  const bizPayments = useMemo(
    () => payments.filter((p) => p.businessId === business.id),
    [payments, business.id]
  );

  const clientCurrency: CurrencyCode =
    business.billingCurrency ??
    (bizPayments[0]?.currency === 'USD' ? 'USD' : 'KES');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    clientCurrency === 'KES' ? 'M-Pesa' : 'Card'
  );
  const [currency, setCurrency] = useState<CurrencyCode>(clientCurrency);
  const [payAmount, setPayAmount] = useState(
    String(
      clientCurrency === 'KES'
        ? currentService?.priceKes ?? 18000
        : currentService?.priceUsd ?? 140
    )
  );
  const [billingPeriod, setBillingPeriod] = useState('December 2026');
  const [mpesaPhone, setMpesaPhone] = useState('+2547');
  const [referenceCode, setReferenceCode] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [submittingPayment, setSubmittingPayment] = useState(false);

  useEffect(() => {
    setCurrency(clientCurrency);
    setPaymentMethod(clientCurrency === 'KES' ? 'M-Pesa' : 'Card');
    setPayAmount(
      String(
        clientCurrency === 'KES'
          ? currentService?.priceKes ?? 18000
          : currentService?.priceUsd ?? 140
      )
    );
  }, [
    business.id,
    clientCurrency,
    currentService?.id,
    currentService?.priceKes,
    currentService?.priceUsd,
  ]);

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
  const bizAppointments = useMemo(
    () => appointments.filter((a) => a.businessId === business.id),
    [appointments, business.id]
  );
  const bizMessages = useMemo(
    () => messages.filter((m) => m.businessId === business.id),
    [messages, business.id]
  );
  const bizSocialAccounts = useMemo(
    () => socialAccounts.filter((a) => a.businessId === business.id),
    [socialAccounts, business.id]
  );
  const bizAccessChecklist = useMemo(
    () => accessChecklistItems.filter((item) => item.businessId === business.id),
    [accessChecklistItems, business.id]
  );
  const bizVaWorkItems = useMemo(
    () =>
      vaWorkItems
        .filter((w) => w.businessId === business.id)
        .map((w) => ({ ...w, vaType: normalizeVaType(w.vaType) })),
    [vaWorkItems, business.id]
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
  const unreadMessagesCount = bizMessages.filter(
    (m) => m.senderRole === 'va' && !m.readByRecipient
  ).length;

  const retainerPercent =
    business.retainerHoursMonthly > 0
      ? Math.min(
          100,
          Math.round((business.hoursLoggedMonthly / business.retainerHoursMonthly) * 100)
        )
      : 0;

  const inputClass =
    'w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600';

  const handleTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim() || submittingTask) return;
    setSubmittingTask(true);
    try {
      await onSubmitClientTask({
        business,
        title: taskTitle,
        description: taskDescription,
        priority: taskPriority,
        category: taskCategory,
        dueDate: taskDueDate,
        estimatedHours: Number(taskEstHours) || 1,
      });
      setTaskTitle('');
      setTaskDescription('');
    } finally {
      setSubmittingTask(false);
    }
  };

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
    if (submittingFeedbackId) return;
    setSubmittingFeedbackId(task.id);
    try {
      const note =
        feedbackDrafts[task.id]?.trim() ||
        (nextStatus === 'Completed'
          ? 'Approved by client in Shared Portal.'
          : 'Revision requested by client.');
      await onSubmitTaskFeedback(task, note, nextStatus);
      setFeedbackDrafts((prev) => ({ ...prev, [task.id]: '' }));
    } finally {
      setSubmittingFeedbackId(null);
    }
  };

  const handleBookApptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apptTitle.trim() || bookingAppt) return;
    setBookingAppt(true);
    try {
      await onBookAppointment({
        business,
        title: apptTitle,
        meetingType: apptType,
        scheduledDate: apptDate,
        scheduledTime: apptTime,
        durationMinutes: Number(apptDuration) || 30,
        details: apptDetails,
      });
      setApptTitle('');
      setApptDetails('');
    } finally {
      setBookingAppt(false);
    }
  };

  const handlePackageSwitch = async (svc: ServicePackage) => {
    if (switchingServiceId) return;
    setSwitchingServiceId(svc.id);
    try {
      await onSelectServicePackage(business, svc);
      setPayAmount(
        String(clientCurrency === 'KES' ? svc.priceKes : svc.priceUsd)
      );
    } finally {
      setSwitchingServiceId(null);
    }
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingPayment) return;
    setSubmittingPayment(true);
    try {
      const pkg = currentService;
      const effectiveMethod: PaymentMethod =
        clientCurrency === 'KES'
          ? 'M-Pesa'
          : paymentMethod === 'M-Pesa'
            ? 'Card'
            : paymentMethod;
      await onSubmitPayment({
        business,
        serviceId: pkg?.id ?? business.selectedServiceId ?? '',
        serviceName: pkg?.name ?? business.selectedServiceName ?? 'Standard',
        amount: Math.max(1, Number(payAmount) || 1),
        currency: clientCurrency,
        billingCycle: pkg?.billingCycle ?? business.billingCycle ?? 'monthly',
        billingPeriod,
        paymentMethod: effectiveMethod,
        mpesaPhone: effectiveMethod === 'M-Pesa' ? mpesaPhone : '',
        referenceCode:
          referenceCode.trim() ||
          `${effectiveMethod === 'M-Pesa' ? 'MPESA' : 'PAY'}-${crypto
            .randomUUID()
            .slice(0, 6)
            .toUpperCase()}`,
        notes: paymentNotes,
      });
      setReferenceCode('');
      setPaymentNotes('');
    } finally {
      setSubmittingPayment(false);
    }
  };

  const navItems: { id: ClientPortalTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'tasks', label: 'Submit Task' },
    {
      id: 'messages',
      label: `Messages${unreadMessagesCount > 0 ? ` (${unreadMessagesCount})` : ''}`,
    },
    { id: 'timeline', label: 'Timeline' },
    { id: 'calendar', label: 'Calendar' },
    { id: 'appointments', label: 'Appointments' },
    { id: 'departments', label: 'Departments' },
    { id: 'payments', label: 'Plan & Pay' },
    { id: 'updates', label: `Updates${unreadCount > 0 ? ` (${unreadCount})` : ''}` },
  ];

  return (
    <div className="min-h-screen bg-[#F4F6F9] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <header className="bg-[#0F213B] border-b border-[#1A3152] text-white sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 py-3 sm:py-3.5 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <Avatar src={business.avatarUrl} name={business.name} size="md" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <h1 className="text-sm sm:text-base font-bold text-white truncate">
                  {business.name}
                </h1>
                {accessibleBusinesses.length > 1 && onSwitchBusiness && (
                  <select
                    value={business.id}
                    onChange={(e) => {
                      const next = accessibleBusinesses.find((b) => b.id === e.target.value);
                      if (next) onSwitchBusiness(next);
                    }}
                    aria-label="Switch business portal"
                    className="text-xs border border-white/20 rounded px-1.5 sm:px-2 py-0.5 bg-[#162C4E] text-white max-w-[100px] sm:max-w-none truncate shrink-0"
                  >
                    {accessibleBusinesses.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <p className="text-[11px] sm:text-xs text-slate-300 truncate">
                Client Portal · {business.clientName}
                {business.selectedServiceName ? ` · ${business.selectedServiceName}` : ''}
                {!isPreviewMode && signedInEmail ? ` · ${signedInEmail}` : ''}
              </p>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-3.5 text-sm font-medium">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors ${
                  activeTab === item.id
                    ? 'text-white border-b-2 border-blue-400'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <ThemeToggleButton theme={theme} onToggle={onToggleTheme} compact tone="navy" />
            {isPreviewMode && onExitPreview ? (
              <button
                type="button"
                onClick={onExitPreview}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Return to VA Console</span>
                <span className="sm:hidden">VA View</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab('tasks')}
                  className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <ListPlus className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Submit Task</span>
                  <span className="sm:hidden">Task</span>
                </button>
                {onSignOut && (
                  <button
                    type="button"
                    onClick={onSignOut}
                    title="Sign out"
                    aria-label="Sign out"
                    className="p-2 text-slate-200 hover:text-white border border-white/15 bg-white/10 hover:bg-white/20 rounded-md transition-colors shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* 4-Column Summary KPI Strip (2 columns on mobile, 4 on desktop) */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Ongoing Tasks
            </div>
            <div className="mt-2 text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
              {ongoingTasks.length}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {completedTasksCount} completed
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Milestones
            </div>
            <div className="mt-2 text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
              {completedMilestonesCount}/{bizMilestones.length}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Live progress
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Waiting Review
            </div>
            <div className="mt-2 text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
              {awaitingFeedbackTasks.length}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Ready for sign-off
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
              {business.selectedServiceName
                ? `${business.selectedServiceName} Plan`
                : 'Monthly Retainer'}
            </div>
            <div className="mt-2 text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
              {business.hoursLoggedMonthly}/{business.retainerHoursMonthly}h
            </div>
            <div className="mt-2 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 dark:bg-blue-500"
                style={{ width: `${retainerPercent}%` }}
              />
            </div>
          </div>
        </section>

        {/* Mobile / Tablet Tab Selector (wraps cleanly without horizontal scroll) */}
        <div className="flex lg:hidden items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg flex-wrap">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                activeTab === item.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Review Action Queue (Visible in Overview when items are Awaiting Feedback) */}
        {activeTab === 'overview' && awaitingFeedbackTasks.length > 0 && (
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Ready for Your Review ({awaitingFeedbackTasks.length})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Approve deliverables to mark them completed, or send revision notes directly to your assistant
                </p>
              </div>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {awaitingFeedbackTasks.map((task) => (
                <div key={task.id} className="p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {task.title}
                      </h3>
                      <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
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
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                          {task.description}
                        </p>
                      )}
                    </div>
                    {task.deliverableUrl && /^https?:\/\//i.test(task.deliverableUrl) && (
                      <a
                        href={task.deliverableUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-md transition-colors whitespace-nowrap shrink-0"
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
                      className="flex-1 px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={submittingFeedbackId === task.id}
                        onClick={() => handleFeedbackAction(task, 'In Progress')}
                        className="px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap disabled:opacity-50"
                      >
                        Request Revision
                      </button>
                      <button
                        type="button"
                        disabled={submittingFeedbackId === task.id}
                        onClick={() => handleFeedbackAction(task, 'Completed')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors whitespace-nowrap disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve &amp; Complete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Overview: Quick Actions + Milestones + Tasks */}
        {activeTab === 'overview' && (
          <>
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Need a task done, a meeting booked, or billing updated?
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Submit tasks directly to your assistant, book consultations, or pay via M-Pesa, Card, or Bank Transfer.
                </p>
              </div>
              <div className="flex items-center gap-2.5 flex-wrap shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('tasks')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
                >
                  <ListPlus className="w-3.5 h-3.5" />
                  Submit Task
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('messages')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Message VA{unreadMessagesCount > 0 ? ` (${unreadMessagesCount})` : ''}
                </button>
                {(() => {
                  const vaWaUrl = buildWhatsappUrl(
                    business.vaWhatsapp,
                    `Hi! Reaching out from ${business.name} via the Deskline Client Portal.`
                  );
                  if (!vaWaUrl) return null;
                  return (
                    <a
                      href={vaWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-md whitespace-nowrap transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp Assistant
                    </a>
                  );
                })()}
                {business.metricoolUrl &&
                  /^https?:\/\/[^\s]+$/i.test(business.metricoolUrl.trim()) && (
                    <a
                      href={business.metricoolUrl.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-md whitespace-nowrap transition-colors"
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      Metricool Analytics
                    </a>
                  )}
                <button
                  type="button"
                  onClick={() => setActiveTab('appointments')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
                >
                  <CalendarClock className="w-3.5 h-3.5" />
                  Book Meeting
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('payments')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  Plan &amp; Pay
                </button>
              </div>
            </section>

            {bizSocialAccounts.length > 0 && (
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Share2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Managed Social Media Accounts ({bizSocialAccounts.length})
                    </h2>
                  </div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Active channels managed for {business.name}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {bizSocialAccounts.map((acc) => (
                    <div
                      key={acc.id}
                      className="p-3.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
                          {acc.platform}
                        </span>
                        <span
                          className={`text-[11px] font-semibold ${
                            acc.status === 'Active'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : acc.status === 'Needs Access'
                                ? 'text-amber-700 dark:text-amber-400'
                                : acc.status === 'Audit Required'
                                  ? 'text-red-700 dark:text-red-400'
                                  : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {acc.status}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {acc.handle}
                        </span>
                        {acc.profileUrl &&
                          /^https?:\/\/[^\s]+$/i.test(acc.profileUrl.trim()) && (
                            <a
                              href={acc.profileUrl.trim()}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline shrink-0"
                            >
                              View
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {acc.followersCount.toLocaleString('en-US')} followers
                        {acc.postingCadence ? ` · ${acc.postingCadence}` : ''}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {bizAccessChecklist.length > 0 && (
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Access Checklist (
                      {bizAccessChecklist.filter((i) => i.status === 'Received').length}/
                      {bizAccessChecklist.length} Received)
                    </h2>
                  </div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Onboarding permissions status (passwords are never stored)
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {bizAccessChecklist.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {item.label}
                        </div>
                        {item.accessMethod && (
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {item.accessMethod}
                          </div>
                        )}
                      </div>
                      <span
                        className={`text-xs font-semibold shrink-0 ${
                          item.status === 'Received'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <Suspense fallback={<LoadingFallback label="Loading timelines..." />}>
              <TimelineMilestones
                milestones={bizMilestones}
                tasks={bizTasks}
                readOnly={true}
              />
            </Suspense>

            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    All Ongoing &amp; Completed Tasks
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Live synced view of every deliverable for {business.name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('tasks')}
                  className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                >
                  + Submit New Task
                </button>
              </div>
              {bizTasks.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  No tasks have been logged for this business yet.
                </div>
              ) : (
                <>
                  {/* Mobile cards (zero horizontal scroll) */}
                  <div className="md:hidden divide-y divide-slate-200 dark:divide-slate-800">
                    {bizTasks.map((task) => (
                      <div key={task.id} className="p-4 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-medium text-sm text-slate-900 dark:text-slate-100">
                            {task.title}
                          </div>
                          <TaskStatusLabel status={task.status} />
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                          <span>{task.milestoneTitle || 'General Operations'}</span>
                          <span aria-hidden="true">·</span>
                          <PriorityText priority={task.priority} />
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            Due {task.dueDate || 'TBD'} · {task.loggedHours}h
                          </span>
                        </div>
                        {task.deliverableUrl && /^https?:\/\//i.test(task.deliverableUrl) && (
                          <a
                            href={task.deliverableUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                          >
                            <ExternalLink className="w-3 h-3" />
                            Open Deliverable
                          </a>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Desktop table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-medium text-slate-500 dark:text-slate-400">
                          <th className="py-3 px-5">Task</th>
                          <th className="py-3 px-4">Milestone</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4">Priority</th>
                          <th className="py-3 px-4 text-right">Due Date</th>
                          <th className="py-3 px-5 text-right">Hours</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                        {bizTasks.map((task) => (
                          <tr
                            key={task.id}
                            className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                          >
                            <td className="py-3 px-5">
                              <div className="font-medium text-slate-900 dark:text-slate-100">
                                {task.title}
                              </div>
                              {task.deliverableUrl && /^https?:\/\//i.test(task.deliverableUrl) && (
                                <a
                                  href={task.deliverableUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  Open Deliverable
                                </a>
                              )}
                              {task.clientFeedback && (
                                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                  Your note: {task.clientFeedback}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">
                              {task.milestoneTitle || 'General Operations'}
                            </td>
                            <td className="py-3 px-4">
                              <TaskStatusLabel status={task.status} />
                            </td>
                            <td className="py-3 px-4">
                              <PriorityText priority={task.priority} />
                            </td>
                            <td className="py-3 px-4 text-right text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
                              {task.dueDate || 'TBD'}
                            </td>
                            <td className="py-3 px-5 text-right text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
                              {task.loggedHours}h
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>
          </>
        )}

        {/* Submit Task + Submit Need / Request Tab */}
        {activeTab === 'tasks' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Submit a New Task
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Add a task directly to your assistant&apos;s To do queue. You&apos;ll receive real-time notifications as work begins and completes.
                </p>

                <form onSubmit={handleTaskSubmit} className="mt-5 space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Task Title
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={180}
                      value={taskTitle}
                      onChange={(e) => setTaskTitle(e.target.value)}
                      placeholder="e.g., Reconcile November customer support tickets"
                      className={inputClass}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Priority
                      </label>
                      <select
                        value={taskPriority}
                        onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                        className={inputClass}
                      >
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                        <option value="Urgent">Urgent</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Deadline
                      </label>
                      <input
                        type="date"
                        value={taskDueDate}
                        onChange={(e) => setTaskDueDate(e.target.value)}
                        className={`${inputClass} font-mono tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Est. Hours
                      </label>
                      <input
                        type="number"
                        min={0.5}
                        max={200}
                        step="0.5"
                        value={taskEstHours}
                        onChange={(e) => setTaskEstHours(e.target.value)}
                        className={`${inputClass} font-mono tabular-nums`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Category
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      value={taskCategory}
                      onChange={(e) => setTaskCategory(e.target.value)}
                      placeholder="Email Management, Customer Service, Reports..."
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Task Instructions
                    </label>
                    <textarea
                      rows={3}
                      maxLength={2000}
                      value={taskDescription}
                      onChange={(e) => setTaskDescription(e.target.value)}
                      placeholder="Describe deliverables, links, or exact outcome expected..."
                      className={inputClass}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingTask}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors disabled:opacity-50"
                  >
                    <ListPlus className="w-3.5 h-3.5" />
                    {submittingTask ? 'Submitting Task...' : 'Submit Task to Assistant'}
                  </button>
                </form>
              </section>

              <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Submit a Need, Credential, or SOP Request
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Share recurring needs, access links, or workflow requests separately from scheduled tasks.
                </p>

                <form onSubmit={handleNeedSubmit} className="mt-5 space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      What do you need?
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={180}
                      value={needTitle}
                      onChange={(e) => setNeedTitle(e.target.value)}
                      placeholder="e.g., Weekly Monday customer inbox digest"
                      className={inputClass}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Category
                      </label>
                      <select
                        value={needType}
                        onChange={(e) => setNeedType(e.target.value as NeedType)}
                        className={inputClass}
                      >
                        <option value="Request">Request</option>
                        <option value="Recurring Need">Recurring Need</option>
                        <option value="Access & Assets">Access &amp; Assets</option>
                        <option value="SOP / Workflow">SOP / Workflow</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Urgency
                      </label>
                      <select
                        value={needUrgency}
                        onChange={(e) => setNeedUrgency(e.target.value as NeedUrgency)}
                        className={inputClass}
                      >
                        <option value="Normal">Normal</option>
                        <option value="Priority">Priority</option>
                        <option value="Critical">Critical</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Details &amp; Context
                    </label>
                    <textarea
                      rows={3}
                      maxLength={2000}
                      value={needDetails}
                      onChange={(e) => setNeedDetails(e.target.value)}
                      placeholder="Share context or recurring cadence..."
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Reference Link (Optional)
                    </label>
                    <input
                      type="url"
                      maxLength={500}
                      value={needLink}
                      onChange={(e) => setNeedLink(e.target.value)}
                      placeholder="https://..."
                      className={inputClass}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingNeed}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {submittingNeed ? 'Sending...' : 'Log Request'}
                  </button>
                </form>
              </section>
            </div>

            {bizNeeds.length > 0 && (
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Your Logged Requests ({bizNeeds.length})
                  </h3>
                </div>
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {bizNeeds.map((need) => (
                    <div key={need.id} className="p-5">
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {need.title}
                      </h4>
                      <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                        <span>{need.needType}</span>
                        <span aria-hidden="true">·</span>
                        <NeedUrgencyText urgency={need.urgency} />
                        <span aria-hidden="true">·</span>
                        <span>Status: {need.status}</span>
                      </div>
                      {need.details && (
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                          {need.details}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {activeTab === 'messages' && (
          <Suspense fallback={<LoadingFallback label="Loading messages..." />}>
            <ClientMessagesView
              mode="client"
              businesses={[business]}
              selectedBusinessId={business.id}
              messages={bizMessages}
              tasks={bizTasks}
              onSendMessage={onSendMessage}
              onMarkRead={onMarkMessageRead}
            />
          </Suspense>
        )}

        {activeTab === 'timeline' && (
          <Suspense fallback={<LoadingFallback label="Loading timelines..." />}>
            <TimelineMilestones
              milestones={bizMilestones}
              tasks={bizTasks}
              readOnly={true}
            />
          </Suspense>
        )}

        {activeTab === 'calendar' && (
          <Suspense fallback={<LoadingFallback label="Loading calendar..." />}>
            <CalendarView
              mode="client"
              appointments={bizAppointments}
              tasks={bizTasks}
              milestones={bizMilestones}
              onQuickCreateAppointment={(dateStr) => {
                setApptDate(dateStr);
                setActiveTab('appointments');
              }}
            />
          </Suspense>
        )}

        {/* Appointments & Consultations Tab */}
        {activeTab === 'appointments' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 h-fit">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Book a Consultation or Meeting
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Request a strategy call, onboarding kickoff, or weekly sync. Your assistant will confirm and attach the meeting link.
              </p>

              <form onSubmit={handleBookApptSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Meeting Topic
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={apptTitle}
                    onChange={(e) => setApptTitle(e.target.value)}
                    placeholder="e.g., Weekly Operations & Inbox Review"
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Meeting Type
                    </label>
                    <select
                      value={apptType}
                      onChange={(e) => setApptType(e.target.value as MeetingType)}
                      className={inputClass}
                    >
                      <option value="Consultation">Consultation</option>
                      <option value="Kickoff Call">Kickoff Call</option>
                      <option value="Weekly Sync">Weekly Sync</option>
                      <option value="Strategy Review">Strategy Review</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Duration
                    </label>
                    <select
                      value={apptDuration}
                      onChange={(e) => setApptDuration(e.target.value)}
                      className={inputClass}
                    >
                      <option value="15">15 min</option>
                      <option value="30">30 min</option>
                      <option value="45">45 min</option>
                      <option value="60">60 min</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Preferred Date
                    </label>
                    <input
                      type="date"
                      required
                      value={apptDate}
                      onChange={(e) => setApptDate(e.target.value)}
                      className={`${inputClass} font-mono tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Preferred Time
                    </label>
                    <input
                      type="time"
                      required
                      value={apptTime}
                      onChange={(e) => setApptTime(e.target.value)}
                      className={`${inputClass} font-mono tabular-nums`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Agenda &amp; Notes
                  </label>
                  <textarea
                    rows={3}
                    maxLength={1500}
                    value={apptDetails}
                    onChange={(e) => setApptDetails(e.target.value)}
                    placeholder="Topics or questions you want to cover..."
                    className={inputClass}
                  />
                </div>

                <button
                  type="submit"
                  disabled={bookingAppt}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors disabled:opacity-50"
                >
                  <CalendarClock className="w-3.5 h-3.5" />
                  {bookingAppt ? 'Booking...' : 'Request Appointment'}
                </button>
              </form>
            </section>

            <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Your Appointments &amp; Consultations ({bizAppointments.length})
                </h2>
              </div>
              {bizAppointments.length === 0 ? (
                <div className="p-10 text-center">
                  <CalendarClock className="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto" />
                  <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                    No appointments scheduled yet. Book a consultation on the left.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {bizAppointments.map((appt) => (
                    <div
                      key={appt.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                          <span>{appt.meetingType}</span>
                          <span aria-hidden="true">·</span>
                          <AppointmentStatusText status={appt.status} />
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {appt.scheduledDate} at {appt.scheduledTime} ({appt.durationMinutes} min)
                          </span>
                        </div>
                        <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {appt.title}
                        </h3>
                        {appt.details && (
                          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                            {appt.details}
                          </p>
                        )}
                        {appt.meetingLink && /^https?:\/\//i.test(appt.meetingLink) && (
                          <a
                            href={appt.meetingLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            Join Video Meeting
                          </a>
                        )}
                      </div>

                      {appt.status !== 'Completed' && appt.status !== 'Cancelled' && (
                        <button
                          type="button"
                          onClick={() => onCancelAppointment(appt)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap shrink-0"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* VA Departments Tab */}
        {activeTab === 'departments' && (
          <div className="space-y-6">
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>VA Support Departments (8)</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Explore your 8 support departments and request work directly with your assistant.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {VA_SPECIALTIES.map((spec) => {
                  const deptCount = bizVaWorkItems.filter((w) => w.vaType === spec.id).length;
                  const isSelected = selectedDepartment === spec.id;
                  return (
                    <div
                      key={spec.id}
                      className={`rounded-lg border p-4 flex flex-col justify-between gap-3 transition-colors ${
                        isSelected
                          ? 'border-blue-600 ring-1 ring-blue-600/20 bg-blue-50/30 dark:bg-blue-950/20'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedDepartment(isSelected ? 'all' : spec.id)
                            }
                            className="text-left text-xs font-bold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400"
                          >
                            {spec.label}
                          </button>
                          <span className="text-xs font-mono font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                            {deptCount}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                          {spec.description}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          {spec.id === 'admin' && (
                            <button
                              type="button"
                              onClick={() => setActiveTab('calendar')}
                              className="text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
                            >
                              Calendar
                            </button>
                          )}
                          {spec.id === 'social_media' &&
                            business.metricoolUrl &&
                            /^https?:\/\/[^\s]+$/i.test(business.metricoolUrl.trim()) && (
                              <a
                                href={business.metricoolUrl.trim()}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
                              >
                                Metricool
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          {spec.id === 'bookkeeping' && (
                            <button
                              type="button"
                              onClick={() => setActiveTab('payments')}
                              className="text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
                            >
                              Plan &amp; Pay
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setTaskCategory(spec.label);
                            setActiveTab('tasks');
                          }}
                          className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:underline ml-auto"
                        >
                          Request Work
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Department Deliverables ({bizVaWorkItems.filter((w) => selectedDepartment === 'all' || w.vaType === selectedDepartment).length})
                </h3>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setSelectedDepartment('all')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                      selectedDepartment === 'all'
                        ? 'bg-blue-700 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    All Departments ({bizVaWorkItems.length})
                  </button>
                  {VA_SPECIALTIES.map((spec) => {
                    const count = bizVaWorkItems.filter((w) => w.vaType === spec.id).length;
                    return (
                      <button
                        key={spec.id}
                        type="button"
                        onClick={() => setSelectedDepartment(spec.id)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                          selectedDepartment === spec.id
                            ? 'bg-blue-700 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {spec.label} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>

              {bizVaWorkItems.filter(
                (w) => selectedDepartment === 'all' || w.vaType === selectedDepartment
              ).length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  No department work items logged for this filter yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {bizVaWorkItems
                    .filter(
                      (w) =>
                        selectedDepartment === 'all' || w.vaType === selectedDepartment
                    )
                    .map((item) => {
                      const deptLabel =
                        VA_SPECIALTIES.find((s) => s.id === item.vaType)?.label ||
                        item.vaType;
                      return (
                        <div
                          key={item.id}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {item.title}
                              </span>
                              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                {deptLabel}
                              </span>
                            </div>
                            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 flex-wrap">
                              <span>{item.deliverableTool}</span>
                              {item.dueDate && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums">
                                    Due {item.dueDate}
                                  </span>
                                </>
                              )}
                            </div>
                            {item.notes && (
                              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                                {item.notes}
                              </p>
                            )}
                          </div>
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 shrink-0">
                            {item.status}
                          </span>
                        </div>
                      );
                    })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* Service Packages, Subscriptions & Payments Tab */}
        {activeTab === 'payments' && (
          <div className="space-y-6">
            {availableServices.length > 0 && (
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Your Service Package
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Select or upgrade your support package at any time. Showing prices in {clientCurrency}.
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 font-mono">
                    Billing currency: {clientCurrency} ({clientCurrency === 'KES' ? 'M-Pesa' : 'Card / Bank Transfer'})
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {availableServices.map((svc) => {
                    const isSelected = svc.id === business.selectedServiceId;
                    const isPopularPkg = svc.isPopular ?? svc.tier === 'Standard';
                    const displayPrice =
                      clientCurrency === 'USD' ? svc.priceUsd : svc.priceKes;
                    const lines = svc.features
                      .split('\n')
                      .map((l) => l.trim())
                      .filter(Boolean);
                    return (
                      <div
                        key={svc.id}
                        className={`rounded-lg border p-5 flex flex-col justify-between gap-4 transition-colors ${
                          isSelected
                            ? 'border-blue-700 dark:border-blue-500 bg-blue-50/40 dark:bg-blue-950/30'
                            : isPopularPkg
                              ? 'border-blue-600/80 dark:border-blue-500/80 ring-1 ring-blue-600/20 bg-white dark:bg-slate-900'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                        }`}
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                              {svc.name}
                            </h3>
                            <div className="flex items-center gap-1.5">
                              {isPopularPkg && (
                                <span className="px-2 py-0.5 text-[11px] font-semibold bg-blue-600 text-white rounded">
                                  Most popular
                                </span>
                              )}
                              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                {isSelected ? 'Current Plan' : svc.tier}
                              </span>
                            </div>
                          </div>
                          <div>
                            <div className="text-xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                              {formatCurrencyAmount(displayPrice, clientCurrency)}{' '}
                              <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                                / {svc.billingCycle === 'monthly' ? 'month' : formatBillingCycleLabel(svc.billingCycle)}
                              </span>
                            </div>
                            <div className="text-xs font-semibold text-blue-700 dark:text-blue-400 font-mono tabular-nums mt-1">
                              {svc.includedHoursMonthly} included hours / month
                            </div>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            {svc.description}
                          </p>
                          {lines.length > 0 && (
                            <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                              {lines.map((line, i) => (
                                <li key={i} className="flex items-start gap-2">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 mt-0.5 shrink-0" />
                                  <span>{line}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={isSelected || switchingServiceId === svc.id}
                          onClick={() => handlePackageSwitch(svc)}
                          className={`w-full py-2 text-xs font-semibold rounded-md transition-colors ${
                            isSelected
                              ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-default'
                              : 'bg-blue-700 hover:bg-blue-800 text-white'
                          }`}
                        >
                          {isSelected
                            ? 'Active Package'
                            : switchingServiceId === svc.id
                              ? 'Updating...'
                              : `Choose ${svc.name}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 h-fit">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Submit a Service Payment
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {clientCurrency === 'KES'
                    ? 'Pay for your retainer, task bundle, or hourly invoice in KES using M-Pesa.'
                    : 'Pay for your retainer, task bundle, or hourly invoice in USD using Card or Bank Transfer.'}
                </p>

                <form onSubmit={handlePaymentSubmit} className="mt-5 space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Payment Method
                      </label>
                      <select
                        value={
                          clientCurrency === 'KES'
                            ? 'M-Pesa'
                            : paymentMethod === 'M-Pesa'
                              ? 'Card'
                              : paymentMethod
                        }
                        onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                        className={inputClass}
                      >
                        {clientCurrency === 'KES' ? (
                          <option value="M-Pesa">M-Pesa (Kenya)</option>
                        ) : (
                          <>
                            <option value="Card">Card</option>
                            <option value="Bank Transfer">Bank Transfer</option>
                          </>
                        )}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Currency
                      </label>
                      <select
                        value={currency}
                        disabled
                        className={`${inputClass} opacity-80 cursor-not-allowed`}
                      >
                        <option value={clientCurrency}>
                          {clientCurrency === 'KES' ? 'KES (M-Pesa)' : 'USD ($)'}
                        </option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Amount ({currency})
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={10000000}
                        step="0.01"
                        required
                        value={payAmount}
                        onChange={(e) => setPayAmount(e.target.value)}
                        className={`${inputClass} font-mono tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Billing Period
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={60}
                        value={billingPeriod}
                        onChange={(e) => setBillingPeriod(e.target.value)}
                        placeholder="December 2026"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  {paymentMethod === 'M-Pesa' && (
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        M-Pesa Phone Number
                      </label>
                      <input
                        type="text"
                        maxLength={30}
                        value={mpesaPhone}
                        onChange={(e) => setMpesaPhone(e.target.value)}
                        placeholder="+254712345678"
                        className={`${inputClass} font-mono tabular-nums`}
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {paymentMethod === 'M-Pesa'
                        ? 'M-Pesa Confirmation Code'
                        : 'Payment Reference / Receipt ID'}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={referenceCode}
                      onChange={(e) => setReferenceCode(e.target.value)}
                      placeholder={
                        paymentMethod === 'M-Pesa' ? 'e.g., SL89MP74KQ' : 'e.g., INV-2026-12'
                      }
                      className={`${inputClass} font-mono`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Notes (Optional)
                    </label>
                    <input
                      type="text"
                      maxLength={500}
                      value={paymentNotes}
                      onChange={(e) => setPaymentNotes(e.target.value)}
                      placeholder="Package renewal or task payment note..."
                      className={inputClass}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingPayment}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors disabled:opacity-50"
                  >
                    {paymentMethod === 'M-Pesa' ? (
                      <Smartphone className="w-3.5 h-3.5" />
                    ) : (
                      <CreditCard className="w-3.5 h-3.5" />
                    )}
                    {submittingPayment ? 'Submitting...' : `Submit ${paymentMethod} Payment`}
                  </button>
                </form>
              </section>

              <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Your Payment History ({bizPayments.length})
                  </h2>
                </div>
                {bizPayments.length === 0 ? (
                  <div className="p-10 text-center">
                    <CreditCard className="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto" />
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                      No payments recorded yet. Submit a payment on the left.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Mobile payment cards */}
                    <div className="md:hidden divide-y divide-slate-200 dark:divide-slate-800">
                      {bizPayments.map((pay) => (
                        <div key={pay.id} className="p-4 space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {pay.serviceName}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                {pay.billingPeriod} · {pay.paidDate}
                              </div>
                            </div>
                            <div className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                              {formatCurrencyAmount(pay.amount, pay.currency)}
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
                            <span className="font-mono tabular-nums">
                              {pay.paymentMethod} · {pay.referenceCode}
                            </span>
                            <PaymentStatusText status={pay.status} />
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Desktop table */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-medium text-slate-500 dark:text-slate-400">
                            <th className="py-3 px-5">Plan &amp; Period</th>
                            <th className="py-3 px-4">Method &amp; Ref</th>
                            <th className="py-3 px-4">Status</th>
                            <th className="py-3 px-5 text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                          {bizPayments.map((pay) => (
                            <tr key={pay.id}>
                              <td className="py-3 px-5">
                                <div className="font-medium text-slate-900 dark:text-slate-100">
                                  {pay.serviceName}
                                </div>
                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                  {pay.billingPeriod} · {pay.paidDate}
                                </div>
                              </td>
                              <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">
                                <div className="font-medium text-slate-800 dark:text-slate-200">
                                  {pay.paymentMethod}
                                </div>
                                <div className="font-mono tabular-nums">
                                  {pay.referenceCode}
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                <PaymentStatusText status={pay.status} />
                              </td>
                              <td className="py-3 px-5 text-right font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                                {formatCurrencyAmount(pay.amount, pay.currency)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </section>
            </div>
          </div>
        )}

        {activeTab === 'updates' && (
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Automated Status Updates ({bizNotifications.length})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Triggered automatically whenever tasks move to In progress, Waiting, or Completed
                </p>
              </div>
            </div>

            {bizNotifications.length === 0 ? (
              <div className="p-10 text-center">
                <Bell className="w-7 h-7 text-slate-400 dark:text-slate-500 mx-auto" />
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  No automated status notifications have been sent yet.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {bizNotifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`p-5 transition-colors ${
                      notif.clientRead
                        ? 'bg-white dark:bg-slate-900'
                        : 'bg-blue-50/40 dark:bg-blue-950/30'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                          <DeliveryChannelText mode={notif.deliveryMode} />
                          <span aria-hidden="true">·</span>
                          <span>
                            {formatTaskStatusLabel(notif.previousStatus)} →{' '}
                            {formatTaskStatusLabel(notif.newStatus)}
                          </span>
                          {!notif.clientRead && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-blue-700 dark:text-blue-400">
                                Unread
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {notif.subject}
                        </h3>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onInspectNotification(notif)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap"
                        >
                          View Message
                        </button>
                        {!notif.clientRead && (
                          <button
                            type="button"
                            onClick={() => onMarkNotificationRead(notif)}
                            className="px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-md transition-colors whitespace-nowrap"
                          >
                            Mark Read
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 line-clamp-2 whitespace-pre-line">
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
