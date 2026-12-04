import { signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AlertCircle,
  ArchiveRestore,
  ArrowRight,
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  CalendarClock,
  CalendarRange,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock,
  Copy,
  CreditCard,
  Edit3,
  Eye,
  FileSpreadsheet,
  FileText,
  Inbox,
  KeyRound,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  MailCheck,
  Menu,
  MessageCircle,
  MessageSquare,
  PackageCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Share2,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Square,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AccessChecklistSavePayload } from './components/AccessChecklistView';
import { Avatar } from './components/Avatar';
import type { PendingCalendarAction } from './components/CalendarConfirmModal';
import type { PendingDocsAction } from './components/DocsConfirmModal';
import type { EditClientFormData } from './components/EditClientModal';
import type { PendingGmailAction } from './components/GmailConfirmModal';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import { InstallDesklinePrompt } from './components/InstallDesklinePrompt';
import { LoadingFallback } from './components/LoadingFallback';
import type { MyContactFormData } from './components/MyContactModal';
import { OfflineFallbackView } from './components/OfflineFallbackView';
import type { QuickAddTaskFormData } from './components/QuickAddTaskModal';
import type { PendingSheetsAction } from './components/SheetsConfirmModal';
import type { SocialAccountFormPayload } from './components/SocialAccountsView';
import {
  BusinessStatusText,
  DeliveryChannelText,
  NeedUrgencyText,
  PriorityText,
  TaskStatusLabel,
} from './components/StatusViews';
import {
  type ActiveTaskTimer,
  formatElapsedClock,
  TaskTimerButton,
} from './components/TaskTimerButton';
import { ThemeToggleButton } from './components/ThemeToggleButton';
import { isValidHttpUrl } from './lib/urls';

const PublicLandingView = lazy(() =>
  import('./components/PublicLandingView').then((m) => ({ default: m.PublicLandingView }))
);
const PublicLegalView = lazy(() =>
  import('./components/PublicLegalView').then((m) => ({ default: m.PublicLegalView }))
);
const ClientPortalView = lazy(() =>
  import('./components/ClientPortalView').then((m) => ({ default: m.ClientPortalView }))
);
const TaskStatusChart = lazy(() =>
  import('./components/TaskStatusChart').then((m) => ({ default: m.TaskStatusChart }))
);
const WeeklyProductivityChart = lazy(() =>
  import('./components/WeeklyProductivityChart').then((m) => ({
    default: m.WeeklyProductivityChart,
  }))
);
const TimelineMilestones = lazy(() =>
  import('./components/TimelineMilestones').then((m) => ({ default: m.TimelineMilestones }))
);
const AccessChecklistView = lazy(() =>
  import('./components/AccessChecklistView').then((m) => ({ default: m.AccessChecklistView }))
);
const AppointmentsView = lazy(() =>
  import('./components/AppointmentsView').then((m) => ({ default: m.AppointmentsView }))
);
const AutomationSettingsView = lazy(() =>
  import('./components/AutomationSettingsView').then((m) => ({
    default: m.AutomationSettingsView,
  }))
);
const CalendarView = lazy(() =>
  import('./components/CalendarView').then((m) => ({ default: m.CalendarView }))
);
const ClientBackupsView = lazy(() =>
  import('./components/ClientBackupsView').then((m) => ({ default: m.ClientBackupsView }))
);
const ClientMessagesView = lazy(() =>
  import('./components/ClientMessagesView').then((m) => ({ default: m.ClientMessagesView }))
);
const EcommerceStoresView = lazy(() =>
  import('./components/EcommerceStoresView').then((m) => ({ default: m.EcommerceStoresView }))
);
const GmailInboxView = lazy(() =>
  import('./components/GmailInboxView').then((m) => ({ default: m.GmailInboxView }))
);
const GoogleDocsView = lazy(() =>
  import('./components/GoogleDocsView').then((m) => ({ default: m.GoogleDocsView }))
);
const GoogleSheetsView = lazy(() =>
  import('./components/GoogleSheetsView').then((m) => ({ default: m.GoogleSheetsView }))
);
const MetricoolView = lazy(() =>
  import('./components/MetricoolView').then((m) => ({ default: m.MetricoolView }))
);
const PaymentsView = lazy(() =>
  import('./components/PaymentsView').then((m) => ({ default: m.PaymentsView }))
);
const ServicesView = lazy(() =>
  import('./components/ServicesView').then((m) => ({ default: m.ServicesView }))
);
const SocialAccountsView = lazy(() =>
  import('./components/SocialAccountsView').then((m) => ({ default: m.SocialAccountsView }))
);
const SuperAdminView = lazy(() =>
  import('./components/SuperAdminView').then((m) => ({ default: m.SuperAdminView }))
);
const VaAssistantsHubView = lazy(() =>
  import('./components/VaAssistantsHubView').then((m) => ({ default: m.VaAssistantsHubView }))
);
const WhatsAppView = lazy(() =>
  import('./components/WhatsAppView').then((m) => ({ default: m.WhatsAppView }))
);

const AppointmentModal = lazy(() =>
  import('./components/AppointmentsView').then((m) => ({ default: m.AppointmentModal }))
);
const BusinessModal = lazy(() =>
  import('./components/Modals').then((m) => ({ default: m.BusinessModal }))
);
const TaskModal = lazy(() =>
  import('./components/Modals').then((m) => ({ default: m.TaskModal }))
);
const MilestoneModal = lazy(() =>
  import('./components/Modals').then((m) => ({ default: m.MilestoneModal }))
);
const NeedModal = lazy(() =>
  import('./components/Modals').then((m) => ({ default: m.NeedModal }))
);
const NotificationPreviewModal = lazy(() =>
  import('./components/Modals').then((m) => ({ default: m.NotificationPreviewModal }))
);
const DeliverWorkModal = lazy(() =>
  import('./components/Modals').then((m) => ({ default: m.DeliverWorkModal }))
);
const CalendarConfirmModal = lazy(() =>
  import('./components/CalendarConfirmModal').then((m) => ({
    default: m.CalendarConfirmModal,
  }))
);
const DocsConfirmModal = lazy(() =>
  import('./components/DocsConfirmModal').then((m) => ({ default: m.DocsConfirmModal }))
);
const EditClientModal = lazy(() =>
  import('./components/EditClientModal').then((m) => ({ default: m.EditClientModal }))
);
const GmailConfirmModal = lazy(() =>
  import('./components/GmailConfirmModal').then((m) => ({ default: m.GmailConfirmModal }))
);
const MyContactModal = lazy(() =>
  import('./components/MyContactModal').then((m) => ({ default: m.MyContactModal }))
);
const QuickAddTaskModal = lazy(() =>
  import('./components/QuickAddTaskModal').then((m) => ({ default: m.QuickAddTaskModal }))
);
const SheetsConfirmModal = lazy(() =>
  import('./components/SheetsConfirmModal').then((m) => ({ default: m.SheetsConfirmModal }))
);
import {
  auth,
  clearCachedAccessToken,
  connectGoogleWorkspace,
  db,
  getFriendlyAuthErrorMessage,
  getGrantedWorkspaceServices,
  type GoogleWorkspaceService,
  handleFirestoreError,
  OperationType,
  reloadCurrentUser,
  resendClientVerificationEmail,
  resolveGoogleRedirectResult,
  sendClientPasswordResetEmail,
  signInClientWithEmailPassword,
  signInWithGoogleBasic,
  signUpClientWithEmailPassword,
  subscribeAuthState,
} from './lib/firebase';
import { useOnlineStatus } from './lib/usePWAInstall';
import { buildWhatsappUrl, isValidWhatsappPhone } from './lib/whatsapp';
import {
  createGmailDraft,
  GmailAuthExpiredError,
  sendGmailMessage,
  trashGmailMessage,
  type GmailMessageSummary,
} from './lib/gmail';
import {
  createGoogleCalendarEvent,
  deleteGoogleCalendarEvent,
  GoogleCalendarAuthExpiredError,
} from './lib/googleCalendar';
import {
  appendGoogleDocText,
  createGoogleDoc,
  GoogleDocsAuthExpiredError,
  type GoogleDocDetail,
} from './lib/docs';
import {
  createGoogleSheet,
  GoogleSheetsAuthExpiredError,
  type GoogleSheetDetail,
} from './lib/sheets';
import {
  isNotifiableStatus,
  shouldTriggerAutomatedNotification,
  triggerTaskStatusNotification,
} from './lib/notifications';
import { formatLocalIsoDate } from './lib/productivity';
import {
  DEFAULT_SERVICE_PACKAGES,
  FIXED_SERVICE_PACKAGE_IDS,
  syncDefaultServicePackages,
} from './lib/seedData';
import {
  BLUEPRINT_LIMITS,
  VA_SPECIALTIES,
  clampNumber,
  formatBillingCycleLabel,
  formatCurrencyAmount,
  formatTaskStatusLabel,
  isBootstrappedSuperAdminEmail,
  isCurrentVaType,
  normalizeEmail,
  normalizeVaType,
  sanitizeText,
  type AccessChecklistItem,
  type AdminRoleRecord,
  type AdminRoleType,
  type Appointment,
  type AppointmentStatus,
  type AutomationRuleSettings,
  type BillingCycle,
  type Business,
  type BusinessStatus,
  type BusinessWorkspaceTab,
  type ClientBackup,
  type ClientBackupCounts,
  type ClientBackupReason,
  type ClientChildCollectionName,
  type ClientMessage,
  type ClientNeed,
  type CurrencyCode,
  type EcommercePlatform,
  type EcommerceStore,
  type EcommerceStoreStatus,
  type MeetingType,
  type MessageType,
  type MetricoolStatus,
  type Milestone,
  type MilestoneStatus,
  type NavSection,
  type NeedType,
  type NeedUrgency,
  type PaymentMethod,
  type PaymentRecord,
  type PaymentStatus,
  type ServicePackage,
  type ServiceTier,
  type SocialAccount,
  type SocialAccountStatus,
  type StatusNotification,
  type Task,
  type TaskPriority,
  type TaskStatus,
  type ThemeMode,
  type TimeEntry,
  type UserProfile,
  type VaType,
  type VaWorkItem,
  type VaWorkStatus,
  type WorkspaceMode,
} from './types';

type SidebarSectionKey =
  | 'home'
  | 'work'
  | 'clients'
  | 'va_departments'
  | 'money'
  | 'connected_apps'
  | 'settings';

const SIDEBAR_SECTIONS_STORAGE_KEY = 'deskline_sidebar_sections_v1';

const DEFAULT_SIDEBAR_SECTIONS: Record<SidebarSectionKey, boolean> = {
  home: true,
  work: true,
  clients: true,
  va_departments: true,
  money: false,
  connected_apps: false,
  settings: false,
};

function getSidebarSectionForNav(section: NavSection): SidebarSectionKey {
  switch (section) {
    case 'overview':
      return 'home';
    case 'tasks':
    case 'milestones':
    case 'needs':
    case 'calendar':
    case 'appointments':
      return 'work';
    case 'messages':
    case 'whatsapp':
    case 'business':
      return 'clients';
    case 'va_assistants':
    case 'social':
    case 'metricool':
    case 'ecommerce':
      return 'va_departments';
    case 'services':
    case 'payments':
      return 'money';
    case 'docs':
    case 'sheets':
    case 'gmail':
      return 'connected_apps';
    case 'notifications':
    case 'automation':
    case 'backups':
    case 'super_admin':
      return 'settings';
    default:
      return 'home';
  }
}

function mergeById<T extends { id: string }>(a: T[], b: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of a) map.set(item.id, item);
  for (const item of b) map.set(item.id, item);
  return Array.from(map.values());
}

function getTimestampMillis(ts?: { toMillis?: () => number }): number {
  return ts && typeof ts.toMillis === 'function' ? ts.toMillis() : 0;
}

function serializeFirestoreValue(val: unknown): unknown {
  if (val === null || val === undefined) return null;
  if (typeof val === 'object' && val !== null) {
    const maybeTs = val as { toDate?: () => Date };
    if (typeof maybeTs.toDate === 'function') {
      return maybeTs.toDate().toISOString();
    }
    if (Array.isArray(val)) {
      return val.map(serializeFirestoreValue);
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = serializeFirestoreValue(v);
      }
    }
    return out;
  }
  return val;
}

function serializeDocForBackup(
  raw: Record<string, unknown>
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v !== undefined) {
      out[k] = serializeFirestoreValue(v);
    }
  }
  return out;
}

const GOOGLE_WS_HINT_PREFIX = 'deskline_google_ws_hint_';

function getWorkspaceHintKey(uid: string): string {
  return `${GOOGLE_WS_HINT_PREFIX}${uid}`;
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [emailVerifiedState, setEmailVerifiedState] = useState(false);
  const [gmailToken, setGmailToken] = useState<string | null>(null);
  const [grantedServices, setGrantedServices] = useState<GoogleWorkspaceService[]>([]);
  const [googleTokenExpired, setGoogleTokenExpired] = useState(false);
  const [wsReconnectDismissed, setWsReconnectDismissed] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authDisplayName, setAuthDisplayName] = useState('');
  const [verificationBusy, setVerificationBusy] = useState(false);

  const [theme, setTheme] = useState<ThemeMode>(() =>
    typeof document !== 'undefined' &&
    document.documentElement.classList.contains('dark')
      ? 'dark'
      : 'light'
  );

  const toggleTheme = () => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      document.documentElement.classList.toggle('dark', next === 'dark');
      try {
        window.localStorage.setItem('deskline_theme', next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  // Dual-source real-time state (VA owner + Client shared access)
  const [ownerBusinesses, setOwnerBusinesses] = useState<Business[]>([]);
  const [clientBusinesses, setClientBusinesses] = useState<Business[]>([]);
  const [ownerTasks, setOwnerTasks] = useState<Task[]>([]);
  const [clientTasks, setClientTasks] = useState<Task[]>([]);
  const [ownerMilestones, setOwnerMilestones] = useState<Milestone[]>([]);
  const [clientMilestones, setClientMilestones] = useState<Milestone[]>([]);
  const [ownerNeeds, setOwnerNeeds] = useState<ClientNeed[]>([]);
  const [clientNeeds, setClientNeeds] = useState<ClientNeed[]>([]);
  const [ownerNotifications, setOwnerNotifications] = useState<StatusNotification[]>([]);
  const [clientNotifications, setClientNotifications] = useState<StatusNotification[]>([]);
  const [ownerServices, setOwnerServices] = useState<ServicePackage[]>([]);
  const [activeServices, setActiveServices] = useState<ServicePackage[]>([]);
  const [ownerAppointments, setOwnerAppointments] = useState<Appointment[]>([]);
  const [clientAppointments, setClientAppointments] = useState<Appointment[]>([]);
  const [ownerPayments, setOwnerPayments] = useState<PaymentRecord[]>([]);
  const [clientPayments, setClientPayments] = useState<PaymentRecord[]>([]);
  const [ownerMessages, setOwnerMessages] = useState<ClientMessage[]>([]);
  const [clientMessages, setClientMessages] = useState<ClientMessage[]>([]);
  const [ownerSocialAccounts, setOwnerSocialAccounts] = useState<SocialAccount[]>([]);
  const [clientSocialAccounts, setClientSocialAccounts] = useState<SocialAccount[]>([]);
  const [ownerTimeEntries, setOwnerTimeEntries] = useState<TimeEntry[]>([]);
  const [clientTimeEntries, setClientTimeEntries] = useState<TimeEntry[]>([]);
  const [ownerVaWorkItems, setOwnerVaWorkItems] = useState<VaWorkItem[]>([]);
  const [clientVaWorkItems, setClientVaWorkItems] = useState<VaWorkItem[]>([]);
  const [ownerEcommerceStores, setOwnerEcommerceStores] = useState<EcommerceStore[]>([]);
  const [clientEcommerceStores, setClientEcommerceStores] = useState<EcommerceStore[]>([]);
  const [ownerAccessChecklist, setOwnerAccessChecklist] = useState<AccessChecklistItem[]>([]);
  const [clientAccessChecklist, setClientAccessChecklist] = useState<AccessChecklistItem[]>([]);
  const [automationSettings, setAutomationSettings] =
    useState<AutomationRuleSettings | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [myAdminRecord, setMyAdminRecord] = useState<AdminRoleRecord | null>(null);
  const [platformUsers, setPlatformUsers] = useState<UserProfile[]>([]);
  const [platformAdmins, setPlatformAdmins] = useState<AdminRoleRecord[]>([]);
  const [clientBackups, setClientBackups] = useState<ClientBackup[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  const isPrimarySuperAdmin = Boolean(
    (user?.emailVerified || emailVerifiedState) &&
      isBootstrappedSuperAdminEmail(user?.email)
  );
  const isSuperAdmin = Boolean(
    (user?.emailVerified || emailVerifiedState) &&
      (isPrimarySuperAdmin ||
        (myAdminRecord?.role === 'super_admin' && myAdminRecord.isActive))
  );

  const [portalParam, setPortalParam] = useState<string | null>(() =>
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('portal')
      : null
  );
  const [inviteOwnerId, setInviteOwnerId] = useState<string | null>(() =>
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('invite')
      : null
  );
  const isOnline = useOnlineStatus();
  const [invitePromptHandled, setInvitePromptHandled] = useState(false);

  const [publicPage, setPublicPage] = useState<'landing' | 'signin' | 'privacy' | 'terms'>(
    () => {
      if (typeof window === 'undefined') return 'landing';
      const path = window.location.pathname.toLowerCase();
      if (path === '/privacy') return 'privacy';
      if (path === '/terms') return 'terms';
      if (path === '/signin' || path === '/login') return 'signin';
      const params = new URLSearchParams(window.location.search);
      if (params.get('portal') || params.get('invite')) return 'signin';
      return 'landing';
    }
  );

  const navigatePublicPage = useCallback(
    (nextPage: 'landing' | 'signin' | 'privacy' | 'terms') => {
      setPublicPage(nextPage);
      if (typeof window !== 'undefined') {
        const targetPath =
          nextPage === 'privacy'
            ? '/privacy'
            : nextPage === 'terms'
              ? '/terms'
              : nextPage === 'signin'
                ? '/signin'
                : '/';
        const search = nextPage === 'signin' ? window.location.search : '';
        if (window.location.pathname !== targetPath) {
          window.history.pushState({}, '', `${targetPath}${search}`);
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    []
  );

  useEffect(() => {
    const onPopState = () => {
      const path = window.location.pathname.toLowerCase();
      if (path === '/privacy') {
        setPublicPage('privacy');
      } else if (path === '/terms') {
        setPublicPage('terms');
      } else if (path === '/signin' || path === '/login') {
        setPublicPage('signin');
      } else {
        setPublicPage('landing');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Navigation & UI state
  const [navSection, setNavSection] = useState<NavSection>('overview');
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null);
  const [businessTab, setBusinessTab] = useState<BusinessWorkspaceTab>('tasks');
  const [taskViewStyle, setTaskViewStyle] = useState<'list' | 'board'>('list');
  const [statusFilter, setStatusFilter] = useState<'All' | TaskStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('va');
  const [previewBusinessId, setPreviewBusinessId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedVaDepartment, setSelectedVaDepartment] = useState<'all' | VaType>('all');
  const [openSidebarGroups, setOpenSidebarGroups] = useState<
    Record<SidebarSectionKey, boolean>
  >(() => {
    const initial = { ...DEFAULT_SIDEBAR_SECTIONS };
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(SIDEBAR_SECTIONS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<Record<SidebarSectionKey, boolean>>;
          for (const key of Object.keys(DEFAULT_SIDEBAR_SECTIONS) as SidebarSectionKey[]) {
            if (typeof parsed[key] === 'boolean') {
              initial[key] = parsed[key] as boolean;
            }
          }
        }
      } catch {
        // Ignore storage read errors
      }
    }
    initial[getSidebarSectionForNav('overview')] = true;
    return initial;
  });

  const toggleSidebarGroup = useCallback((key: SidebarSectionKey) => {
    setOpenSidebarGroups((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(SIDEBAR_SECTIONS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage write errors
        }
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const activeGroup = getSidebarSectionForNav(navSection);
    setOpenSidebarGroups((prev) => {
      if (prev[activeGroup]) return prev;
      const next = { ...prev, [activeGroup]: true };
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(SIDEBAR_SECTIONS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage write errors
        }
      }
      return next;
    });
  }, [navSection]);

  const [clientSearch, setClientSearch] = useState('');
  const [chartBizId, setChartBizId] = useState<'all' | string>('all');

  // Task Timer state
  const [activeTimer, setActiveTimer] = useState<ActiveTaskTimer | null>(null);
  const [timerNowMs, setTimerNowMs] = useState<number>(() => Date.now());
  const [timerSavingId, setTimerSavingId] = useState<string | null>(null);

  // Modals & notifications
  const [businessModalOpen, setBusinessModalOpen] = useState(false);
  const [editingBusiness, setEditingBusiness] = useState<Business | null>(null);
  const [editingClientDetails, setEditingClientDetails] =
    useState<Business | null>(null);
  const [myContactModalOpen, setMyContactModalOpen] = useState(false);
  const [clientRegModalOpen, setClientRegModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [quickTaskModalOpen, setQuickTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deliveringTask, setDeliveringTask] = useState<Task | null>(null);
  const [convertingNeed, setConvertingNeed] = useState<ClientNeed | null>(null);
  const [emailTaskPrefill, setEmailTaskPrefill] = useState<{
    businessId?: string;
    title: string;
    details: string;
  } | null>(null);
  const [emailNeedPrefill, setEmailNeedPrefill] = useState<{
    businessId?: string;
    title: string;
    details: string;
  } | null>(null);
  const [milestoneModalOpen, setMilestoneModalOpen] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null);
  const [needModalOpen, setNeedModalOpen] = useState(false);
  const [previewNotification, setPreviewNotification] =
    useState<StatusNotification | null>(null);
  const [pendingGmailAction, setPendingGmailAction] =
    useState<PendingGmailAction | null>(null);
  const [pendingGmailNotificationId, setPendingGmailNotificationId] = useState<
    string | null
  >(null);
  const [gmailRefreshKey, setGmailRefreshKey] = useState(0);
  const [pendingCalendarAction, setPendingCalendarAction] =
    useState<PendingCalendarAction | null>(null);
  const [calendarRefreshKey, setCalendarRefreshKey] = useState(0);
  const [pendingDocsAction, setPendingDocsAction] =
    useState<PendingDocsAction | null>(null);
  const [docsRefreshKey, setDocsRefreshKey] = useState(0);
  const [pendingSheetsAction, setPendingSheetsAction] =
    useState<PendingSheetsAction | null>(null);
  const [sheetsRefreshKey, setSheetsRefreshKey] = useState(0);
  const [calendarQuickApptDate, setCalendarQuickApptDate] = useState<string | null>(
    null
  );
  const [calendarQuickTaskDate, setCalendarQuickTaskDate] = useState<string | null>(
    null
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [clearClientsConfirmOpen, setClearClientsConfirmOpen] = useState(false);
  const [clearingClients, setClearingClients] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  useEffect(() => {
    if (!activeTimer) return;
    setTimerNowMs(Date.now());
    const intervalId = window.setInterval(() => {
      setTimerNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [activeTimer]);

  const syncSignedInUserProfile = useCallback(async (signedInUser: User) => {
    if (!signedInUser.email || !signedInUser.emailVerified) return;
    const userRef = doc(db, 'users', signedInUser.uid);
    const profilePayload = {
      uid: signedInUser.uid,
      displayName: sanitizeText(
        signedInUser.displayName || signedInUser.email.split('@')[0] || 'User',
        BLUEPRINT_LIMITS.nameMax
      ),
      email: normalizeEmail(signedInUser.email),
      photoUrl: sanitizeText(signedInUser.photoURL || '', BLUEPRINT_LIMITS.urlMax),
      rolePreference: 'va' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      const existingSnap = await getDoc(userRef);
      if (!existingSnap.exists()) {
        await setDoc(userRef, profilePayload);
      } else {
        const existingData = existingSnap.data() as Partial<UserProfile>;
        await updateDoc(userRef, {
          displayName: sanitizeText(
            existingData.displayName || profilePayload.displayName,
            BLUEPRINT_LIMITS.nameMax
          ),
          photoUrl: profilePayload.photoUrl,
          ...(isBootstrappedSuperAdminEmail(signedInUser.email)
            ? { rolePreference: 'va' as const }
            : {}),
          updatedAt: serverTimestamp(),
        });
      }

      if (isBootstrappedSuperAdminEmail(signedInUser.email)) {
        const adminRef = doc(db, 'admins', signedInUser.uid);
        const adminSnap = await getDoc(adminRef);
        if (!adminSnap.exists()) {
          await setDoc(adminRef, {
            uid: signedInUser.uid,
            email: normalizeEmail(signedInUser.email),
            displayName: profilePayload.displayName,
            role: 'super_admin',
            isActive: true,
            grantedByUid: signedInUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const code = (err as { code?: string })?.code || '';
      if (msg.includes('client is offline') || code === 'unavailable') {
        console.warn('Firestore temporarily offline during profile sync.');
        return;
      }
      handleFirestoreError(err, OperationType.WRITE, `users/${signedInUser.uid}`);
    }
  }, []);

  // Auth listener & user profile sync (including standalone PWA redirect sign-in completion)
  useEffect(() => {
    void resolveGoogleRedirectResult().then((redirectOutcome) => {
      if (redirectOutcome.error) {
        setAuthError(getFriendlyAuthErrorMessage(redirectOutcome.error));
      } else if (redirectOutcome.accessToken) {
        setGmailToken(redirectOutcome.accessToken);
        setGrantedServices(redirectOutcome.grantedServices);
        setGoogleTokenExpired(false);
      }
    });

    const unsub = subscribeAuthState(async (nextUser, nextToken) => {
      setUser(nextUser);
      setEmailVerifiedState(Boolean(nextUser?.emailVerified));
      setGmailToken(nextToken);
      setGrantedServices(nextToken ? getGrantedWorkspaceServices() : []);
      if (nextUser && !nextToken) {
        try {
          const hadWs = window.localStorage.getItem(getWorkspaceHintKey(nextUser.uid));
          setGoogleTokenExpired(hadWs === '1');
        } catch {
          setGoogleTokenExpired(false);
        }
      } else if (nextToken) {
        setGoogleTokenExpired(false);
      } else {
        setGoogleTokenExpired(false);
      }
      setAuthReady(true);

      if (nextUser && nextUser.email && nextUser.emailVerified) {
        await syncSignedInUserProfile(nextUser);
      } else if (!nextUser) {
        setUserProfile(null);
        setMyAdminRecord(null);
        setPlatformUsers([]);
        setPlatformAdmins([]);
        setClientBackups([]);
        setOwnerTimeEntries([]);
        setClientTimeEntries([]);
        setOwnerVaWorkItems([]);
        setClientVaWorkItems([]);
        setOwnerEcommerceStores([]);
        setClientEcommerceStores([]);
      }
    });
    return () => unsub();
  }, [syncSignedInUserProfile]);

  // Watch the signed-in user's own admin role doc cleanly (supports promoted super_admins reactively)
  useEffect(() => {
    if (!authReady || !user || !user.email || !emailVerifiedState) {
      setMyAdminRecord(null);
      return;
    }
    const uid = user.uid;
    const unsub = onSnapshot(
      doc(db, 'admins', uid),
      (snap) => {
        setMyAdminRecord(snap.exists() ? (snap.data() as AdminRoleRecord) : null);
      },
      (err) => handleFirestoreError(err, OperationType.GET, `admins/${uid}`)
    );
    return () => unsub();
  }, [authReady, user, emailVerifiedState]);

  // Real-time Firestore listeners (only active when signed in and email verified)
  useEffect(() => {
    if (!authReady || !user || !user.email || !emailVerifiedState) {
      setOwnerBusinesses([]);
      setClientBusinesses([]);
      setOwnerServices([]);
      setActiveServices([]);
      setPlatformUsers([]);
      setPlatformAdmins([]);
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    const uid = user.uid;
    const email = normalizeEmail(user.email);

    const unsubs: (() => void)[] = [];

    // Super Admin platform-wide subscriptions OR Owner-scoped subscriptions
    unsubs.push(
      onSnapshot(
        isSuperAdmin
          ? collection(db, 'businesses')
          : query(collection(db, 'businesses'), where('ownerId', '==', uid)),
        (snap) => {
          setOwnerBusinesses(snap.docs.map((d) => d.data() as Business));
          setDataLoading(false);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'businesses')
      )
    );
    unsubs.push(
      onSnapshot(
        isSuperAdmin
          ? collection(db, 'tasks')
          : query(collection(db, 'tasks'), where('ownerId', '==', uid)),
        (snap) => setOwnerTasks(snap.docs.map((d) => d.data() as Task)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'tasks')
      )
    );
    unsubs.push(
      onSnapshot(
        isSuperAdmin
          ? collection(db, 'milestones')
          : query(collection(db, 'milestones'), where('ownerId', '==', uid)),
        (snap) => setOwnerMilestones(snap.docs.map((d) => d.data() as Milestone)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'milestones')
      )
    );
    unsubs.push(
      onSnapshot(
        isSuperAdmin
          ? collection(db, 'needs')
          : query(collection(db, 'needs'), where('ownerId', '==', uid)),
        (snap) => setOwnerNeeds(snap.docs.map((d) => d.data() as ClientNeed)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'needs')
      )
    );
    unsubs.push(
      onSnapshot(
        isSuperAdmin
          ? collection(db, 'notifications')
          : query(collection(db, 'notifications'), where('ownerId', '==', uid)),
        (snap) =>
          setOwnerNotifications(snap.docs.map((d) => d.data() as StatusNotification)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
      )
    );
    unsubs.push(
      onSnapshot(
        doc(db, 'automationSettings', uid),
        (snap) => {
          setAutomationSettings(
            snap.exists() ? (snap.data() as AutomationRuleSettings) : null
          );
        },
        (err) =>
          handleFirestoreError(err, OperationType.GET, `automationSettings/${uid}`)
      )
    );
    unsubs.push(
      onSnapshot(
        doc(db, 'users', uid),
        (snap) => {
          setUserProfile(snap.exists() ? (snap.data() as UserProfile) : null);
        },
        (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
      )
    );

    unsubs.push(
      onSnapshot(
        isSuperAdmin
          ? collection(db, 'services')
          : query(collection(db, 'services'), where('ownerId', '==', uid)),
        (snap) => setOwnerServices(snap.docs.map((d) => d.data() as ServicePackage)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'services')
      )
    );
    unsubs.push(
      onSnapshot(
        query(collection(db, 'services'), where('isActive', '==', true)),
        (snap) => setActiveServices(snap.docs.map((d) => d.data() as ServicePackage)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'services')
      )
    );
    unsubs.push(
      onSnapshot(
        isSuperAdmin
          ? collection(db, 'appointments')
          : query(collection(db, 'appointments'), where('ownerId', '==', uid)),
        (snap) => setOwnerAppointments(snap.docs.map((d) => d.data() as Appointment)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'appointments')
      )
    );
    unsubs.push(
      onSnapshot(
        isSuperAdmin
          ? collection(db, 'payments')
          : query(collection(db, 'payments'), where('ownerId', '==', uid)),
        (snap) => setOwnerPayments(snap.docs.map((d) => d.data() as PaymentRecord)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'payments')
      )
    );
    unsubs.push(
      onSnapshot(
        isSuperAdmin
          ? collection(db, 'messages')
          : query(collection(db, 'messages'), where('ownerId', '==', uid)),
        (snap) => setOwnerMessages(snap.docs.map((d) => d.data() as ClientMessage)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'messages')
      )
    );
    unsubs.push(
      onSnapshot(
        isSuperAdmin
          ? collection(db, 'socialAccounts')
          : query(collection(db, 'socialAccounts'), where('ownerId', '==', uid)),
        (snap) =>
          setOwnerSocialAccounts(snap.docs.map((d) => d.data() as SocialAccount)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'socialAccounts')
      )
    );
    unsubs.push(
      onSnapshot(
        isSuperAdmin
          ? collection(db, 'timeEntries')
          : query(collection(db, 'timeEntries'), where('ownerId', '==', uid)),
        (snap) => setOwnerTimeEntries(snap.docs.map((d) => d.data() as TimeEntry)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'timeEntries')
      )
    );
    unsubs.push(
      onSnapshot(
        isSuperAdmin
          ? collection(db, 'vaWorkItems')
          : query(collection(db, 'vaWorkItems'), where('ownerId', '==', uid)),
        (snap) => setOwnerVaWorkItems(snap.docs.map((d) => d.data() as VaWorkItem)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'vaWorkItems')
      )
    );
    unsubs.push(
      onSnapshot(
        isSuperAdmin
          ? collection(db, 'ecommerceStores')
          : query(collection(db, 'ecommerceStores'), where('ownerId', '==', uid)),
        (snap) =>
          setOwnerEcommerceStores(snap.docs.map((d) => d.data() as EcommerceStore)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'ecommerceStores')
      )
    );
    unsubs.push(
      onSnapshot(
        isSuperAdmin
          ? collection(db, 'accessChecklistItems')
          : query(collection(db, 'accessChecklistItems'), where('ownerId', '==', uid)),
        (snap) =>
          setOwnerAccessChecklist(
            snap.docs.map((d) => d.data() as AccessChecklistItem)
          ),
        (err) =>
          handleFirestoreError(err, OperationType.LIST, 'accessChecklistItems')
      )
    );
    unsubs.push(
      onSnapshot(
        isSuperAdmin
          ? collection(db, 'clientBackups')
          : query(collection(db, 'clientBackups'), where('ownerId', '==', uid)),
        (snap) => {
          const list = snap.docs.map((d) => d.data() as ClientBackup);
          list.sort(
            (a, b) =>
              getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt)
          );
          setClientBackups(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'clientBackups')
      )
    );

    if (isSuperAdmin) {
      unsubs.push(
        onSnapshot(
          collection(db, 'users'),
          (snap) => setPlatformUsers(snap.docs.map((d) => d.data() as UserProfile)),
          (err) => handleFirestoreError(err, OperationType.LIST, 'users')
        )
      );
      unsubs.push(
        onSnapshot(
          collection(db, 'admins'),
          (snap) =>
            setPlatformAdmins(snap.docs.map((d) => d.data() as AdminRoleRecord)),
          (err) => handleFirestoreError(err, OperationType.LIST, 'admins')
        )
      );
    } else {
      setPlatformUsers([]);
      setPlatformAdmins([]);
    }

    // Client shared access subscriptions
    if (!isSuperAdmin) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'businesses'), where('clientEmail', '==', email)),
          (snap) => setClientBusinesses(snap.docs.map((d) => d.data() as Business)),
          (err) => handleFirestoreError(err, OperationType.LIST, 'businesses')
        )
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, 'tasks'), where('clientEmail', '==', email)),
          (snap) => setClientTasks(snap.docs.map((d) => d.data() as Task)),
          (err) => handleFirestoreError(err, OperationType.LIST, 'tasks')
        )
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, 'milestones'), where('clientEmail', '==', email)),
          (snap) => setClientMilestones(snap.docs.map((d) => d.data() as Milestone)),
          (err) => handleFirestoreError(err, OperationType.LIST, 'milestones')
        )
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, 'needs'), where('clientEmail', '==', email)),
          (snap) => setClientNeeds(snap.docs.map((d) => d.data() as ClientNeed)),
          (err) => handleFirestoreError(err, OperationType.LIST, 'needs')
        )
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, 'notifications'), where('clientEmail', '==', email)),
          (snap) =>
            setClientNotifications(snap.docs.map((d) => d.data() as StatusNotification)),
          (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
        )
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, 'appointments'), where('clientEmail', '==', email)),
          (snap) => setClientAppointments(snap.docs.map((d) => d.data() as Appointment)),
          (err) => handleFirestoreError(err, OperationType.LIST, 'appointments')
        )
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, 'payments'), where('clientEmail', '==', email)),
          (snap) => setClientPayments(snap.docs.map((d) => d.data() as PaymentRecord)),
          (err) => handleFirestoreError(err, OperationType.LIST, 'payments')
        )
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, 'messages'), where('clientEmail', '==', email)),
          (snap) => setClientMessages(snap.docs.map((d) => d.data() as ClientMessage)),
          (err) => handleFirestoreError(err, OperationType.LIST, 'messages')
        )
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, 'socialAccounts'), where('clientEmail', '==', email)),
          (snap) =>
            setClientSocialAccounts(snap.docs.map((d) => d.data() as SocialAccount)),
          (err) => handleFirestoreError(err, OperationType.LIST, 'socialAccounts')
        )
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, 'timeEntries'), where('clientEmail', '==', email)),
          (snap) => setClientTimeEntries(snap.docs.map((d) => d.data() as TimeEntry)),
          (err) => handleFirestoreError(err, OperationType.LIST, 'timeEntries')
        )
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, 'vaWorkItems'), where('clientEmail', '==', email)),
          (snap) => setClientVaWorkItems(snap.docs.map((d) => d.data() as VaWorkItem)),
          (err) => handleFirestoreError(err, OperationType.LIST, 'vaWorkItems')
        )
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, 'ecommerceStores'), where('clientEmail', '==', email)),
          (snap) =>
            setClientEcommerceStores(snap.docs.map((d) => d.data() as EcommerceStore)),
          (err) => handleFirestoreError(err, OperationType.LIST, 'ecommerceStores')
        )
      );
      unsubs.push(
        onSnapshot(
          query(
            collection(db, 'accessChecklistItems'),
            where('clientEmail', '==', email)
          ),
          (snap) =>
            setClientAccessChecklist(
              snap.docs.map((d) => d.data() as AccessChecklistItem)
            ),
          (err) =>
            handleFirestoreError(err, OperationType.LIST, 'accessChecklistItems')
        )
      );
    } else {
      setClientBusinesses([]);
      setClientTasks([]);
      setClientMilestones([]);
      setClientNeeds([]);
      setClientNotifications([]);
      setClientAppointments([]);
      setClientPayments([]);
      setClientMessages([]);
      setClientSocialAccounts([]);
      setClientTimeEntries([]);
      setClientVaWorkItems([]);
      setClientEcommerceStores([]);
      setClientAccessChecklist([]);
    }

    return () => {
      for (const unsub of unsubs) unsub();
    };
  }, [authReady, user, emailVerifiedState, isSuperAdmin]);

  // Merged datasets
  const businesses = useMemo(
    () =>
      mergeById(ownerBusinesses, clientBusinesses).sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    [ownerBusinesses, clientBusinesses]
  );
  const tasks = useMemo(
    () =>
      mergeById(ownerTasks, clientTasks).sort(
        (a, b) => getTimestampMillis(b.updatedAt) - getTimestampMillis(a.updatedAt)
      ),
    [ownerTasks, clientTasks]
  );
  const milestones = useMemo(
    () =>
      mergeById(ownerMilestones, clientMilestones).sort((a, b) =>
        (a.targetDate || '').localeCompare(b.targetDate || '')
      ),
    [ownerMilestones, clientMilestones]
  );
  const needs = useMemo(
    () =>
      mergeById(ownerNeeds, clientNeeds).sort(
        (a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt)
      ),
    [ownerNeeds, clientNeeds]
  );
  const notifications = useMemo(
    () =>
      mergeById(ownerNotifications, clientNotifications).sort(
        (a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt)
      ),
    [ownerNotifications, clientNotifications]
  );
  const services = useMemo(
    () =>
      mergeById(ownerServices, activeServices).sort(
        (a, b) => a.priceUsd - b.priceUsd
      ),
    [ownerServices, activeServices]
  );

  const userEmailByUid = useMemo(() => {
    const map: Record<string, string> = {};
    for (const u of platformUsers) {
      if (u.uid && u.email) map[u.uid] = u.email;
    }
    for (const a of platformAdmins) {
      if (a.uid && a.email && !map[a.uid]) map[a.uid] = a.email;
    }
    if (user?.uid && user?.email && !map[user.uid]) {
      map[user.uid] = user.email;
    }
    return map;
  }, [platformUsers, platformAdmins, user?.uid, user?.email]);

  const adminOwnerIds = useMemo(() => {
    const ids = new Set<string>();
    const envAdminOwnerId = (
      import.meta.env.VITE_ADMIN_OWNER_ID as string | undefined
    )?.trim();
    if (envAdminOwnerId) ids.add(envAdminOwnerId);
    if (isSuperAdmin && user?.uid) ids.add(user.uid);
    for (const admin of platformAdmins) {
      if (admin.isActive && admin.uid) ids.add(admin.uid);
    }
    for (const profile of platformUsers) {
      if (profile.uid && isBootstrappedSuperAdminEmail(profile.email)) {
        ids.add(profile.uid);
      }
    }
    const fixedIds = new Set<string>(Object.values(FIXED_SERVICE_PACKAGE_IDS));
    for (const svc of services) {
      if (fixedIds.has(svc.id) && svc.ownerId) {
        ids.add(svc.ownerId);
      }
    }
    return ids;
  }, [isSuperAdmin, user?.uid, platformAdmins, platformUsers, services]);

  const adminOwnedServices = useMemo(() => {
    if (adminOwnerIds.size === 0) return [];
    return services.filter((s) => adminOwnerIds.has(s.ownerId));
  }, [services, adminOwnerIds]);
  const appointments = useMemo(
    () =>
      mergeById(ownerAppointments, clientAppointments).sort((a, b) =>
        `${a.scheduledDate} ${a.scheduledTime}`.localeCompare(
          `${b.scheduledDate} ${b.scheduledTime}`
        )
      ),
    [ownerAppointments, clientAppointments]
  );
  const payments = useMemo(
    () =>
      mergeById(ownerPayments, clientPayments).sort(
        (a, b) =>
          getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt) ||
          b.paidDate.localeCompare(a.paidDate)
      ),
    [ownerPayments, clientPayments]
  );
  const messages = useMemo(
    () =>
      mergeById(ownerMessages, clientMessages).sort(
        (a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt)
      ),
    [ownerMessages, clientMessages]
  );
  const socialAccounts = useMemo(
    () =>
      mergeById(ownerSocialAccounts, clientSocialAccounts).sort(
        (a, b) =>
          a.businessName.localeCompare(b.businessName) ||
          a.platform.localeCompare(b.platform) ||
          a.handle.localeCompare(b.handle)
      ),
    [ownerSocialAccounts, clientSocialAccounts]
  );
  const timeEntries = useMemo(
    () =>
      mergeById(ownerTimeEntries, clientTimeEntries).sort(
        (a, b) =>
          b.loggedDate.localeCompare(a.loggedDate) ||
          getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt)
      ),
    [ownerTimeEntries, clientTimeEntries]
  );
  const vaWorkItems = useMemo(
    () =>
      mergeById(ownerVaWorkItems, clientVaWorkItems)
        .map((item) => ({
          ...item,
          vaType: normalizeVaType(item.vaType),
        }))
        .sort(
          (a, b) => getTimestampMillis(b.updatedAt) - getTimestampMillis(a.updatedAt)
        ),
    [ownerVaWorkItems, clientVaWorkItems]
  );
  const ecommerceStores = useMemo(
    () =>
      mergeById(ownerEcommerceStores, clientEcommerceStores).sort(
        (a, b) =>
          a.businessName.localeCompare(b.businessName) ||
          a.storeName.localeCompare(b.storeName)
      ),
    [ownerEcommerceStores, clientEcommerceStores]
  );
  const accessChecklistItems = useMemo(
    () =>
      mergeById(ownerAccessChecklist, clientAccessChecklist).sort(
        (a, b) =>
          a.businessName.localeCompare(b.businessName) ||
          a.label.localeCompare(b.label)
      ),
    [ownerAccessChecklist, clientAccessChecklist]
  );

  // Per-service scoped Workspace tokens (Fix 1)
  const gmailServiceToken =
    gmailToken && grantedServices.includes('gmail') ? gmailToken : null;
  const calendarServiceToken =
    gmailToken && grantedServices.includes('calendar') ? gmailToken : null;
  const docsServiceToken =
    gmailToken && grantedServices.includes('docs') ? gmailToken : null;
  const sheetsServiceToken =
    gmailToken && grantedServices.includes('sheets') ? gmailToken : null;

  // Detect ?portal=<businessId> share link, ?invite=<vaUid> signup link, or client-only signed-in user
  useEffect(() => {
    if (portalParam) {
      if (businesses.some((b) => b.id === portalParam)) {
        setPreviewBusinessId(portalParam);
        setWorkspaceMode('client_portal');
      }
      return;
    }

    if (inviteOwnerId && !dataLoading && !invitePromptHandled) {
      const existingInvitedBiz = clientBusinesses.find(
        (b) => b.ownerId === inviteOwnerId
      );
      if (existingInvitedBiz) {
        setPreviewBusinessId(existingInvitedBiz.id);
        setWorkspaceMode('client_portal');
      } else if (ownerBusinesses.length === 0) {
        setClientRegModalOpen(true);
      }
      setInvitePromptHandled(true);
      return;
    }

    if (
      !isSuperAdmin &&
      !dataLoading &&
      ownerBusinesses.length === 0 &&
      clientBusinesses.length > 0
    ) {
      setPreviewBusinessId((prev) =>
        prev && clientBusinesses.some((b) => b.id === prev)
          ? prev
          : clientBusinesses[0].id
      );
      setWorkspaceMode('client_portal');
    }
  }, [
    portalParam,
    inviteOwnerId,
    invitePromptHandled,
    businesses,
    ownerBusinesses.length,
    clientBusinesses,
    dataLoading,
    isSuperAdmin,
  ]);

  const migratedVaItemIdsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!user || !(user.emailVerified || emailVerifiedState) || dataLoading) return;
    const legacyItems = ownerVaWorkItems.filter(
      (item) =>
        !isCurrentVaType(item.vaType) && !migratedVaItemIdsRef.current.has(item.id)
    );
    if (legacyItems.length === 0) return;

    for (const item of legacyItems) {
      migratedVaItemIdsRef.current.add(item.id);
    }

    (async () => {
      try {
        for (let i = 0; i < legacyItems.length; i += 450) {
          const batch = writeBatch(db);
          for (const item of legacyItems.slice(i, i + 450)) {
            batch.update(doc(db, 'vaWorkItems', item.id), {
              vaType: normalizeVaType(item.vaType),
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
        }
      } catch (err) {
        console.error('Failed to migrate legacy VA work item types:', err);
      }
    })();
  }, [user, emailVerifiedState, dataLoading, ownerVaWorkItems]);

  const servicesSyncAttemptedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (
      !user ||
      !(user.emailVerified || emailVerifiedState) ||
      dataLoading ||
      !isSuperAdmin
    ) {
      return;
    }

    const storageKey = `deskline_services_v3_synced:${user.uid}`;
    if (servicesSyncAttemptedRef.current.has(user.uid)) return;
    try {
      if (localStorage.getItem(storageKey) === '1') {
        servicesSyncAttemptedRef.current.add(user.uid);
        return;
      }
    } catch {
      // Ignore storage access errors
    }

    servicesSyncAttemptedRef.current.add(user.uid);
    (async () => {
      try {
        await syncDefaultServicePackages(user.uid, ownerServices);
        try {
          localStorage.setItem(storageKey, '1');
        } catch {
          // Ignore storage access errors
        }
      } catch (err) {
        console.error('Failed to sync default service packages:', err);
      }
    })();
  }, [
    user,
    emailVerifiedState,
    dataLoading,
    isSuperAdmin,
    ownerServices,
  ]);

  const activeBusiness = useMemo(
    () => businesses.find((b) => b.id === selectedBusinessId) ?? null,
    [businesses, selectedBusinessId]
  );

  const portalBusiness = useMemo(
    () => businesses.find((b) => b.id === previewBusinessId) ?? null,
    [businesses, previewBusinessId]
  );

  const isPortalAccessRestricted = Boolean(
    user &&
      !dataLoading &&
      portalParam &&
      !businesses.some((b) => b.id === portalParam)
  );

  const registrationServices = useMemo(() => {
    const active = adminOwnedServices.filter((s) => s.isActive);
    const pool =
      inviteOwnerId && adminOwnerIds.has(inviteOwnerId)
        ? active.filter((s) => s.ownerId === inviteOwnerId)
        : active;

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
            Math.max(
              getTimestampMillis(svc.updatedAt),
              getTimestampMillis(svc.createdAt)
            ) >
              Math.max(
                getTimestampMillis(existing.updatedAt),
                getTimestampMillis(existing.createdAt)
              ))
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
  }, [adminOwnedServices, inviteOwnerId, adminOwnerIds]);

  const nowDate = new Date();
  const todayStr = `${nowDate.getFullYear()}-${String(
    nowDate.getMonth() + 1
  ).padStart(2, '0')}-${String(nowDate.getDate()).padStart(2, '0')}`;

  const openTasks = useMemo(
    () => tasks.filter((t) => t.status !== 'Completed' && t.status !== 'Archive'),
    [tasks]
  );

  const upcomingSchedule = useMemo(() => {
    type ScheduleEntry = {
      id: string;
      kind: 'appointment' | 'deadline';
      title: string;
      businessId: string;
      businessName: string;
      date: string;
      time: string;
      meta: string;
      task?: Task;
    };
    const items: ScheduleEntry[] = [];
    for (const appt of appointments) {
      if (
        (appt.status === 'Requested' ||
          appt.status === 'Confirmed' ||
          appt.status === 'Rescheduled') &&
        appt.scheduledDate >= todayStr
      ) {
        items.push({
          id: `appt_${appt.id}`,
          kind: 'appointment',
          title: appt.title,
          businessId: appt.businessId,
          businessName: appt.businessName,
          date: appt.scheduledDate,
          time: appt.scheduledTime || 'TBD',
          meta: `${appt.meetingType} · ${appt.status}`,
        });
      }
    }
    for (const t of openTasks) {
      if (t.dueDate && t.dueDate > todayStr) {
        items.push({
          id: `task_${t.id}`,
          kind: 'deadline',
          title: t.title,
          businessId: t.businessId,
          businessName: t.businessName,
          date: t.dueDate,
          time: 'Due date',
          meta: formatTaskStatusLabel(t.status),
          task: t,
        });
      }
    }
    items.sort((a, b) => {
      const d = a.date.localeCompare(b.date);
      return d !== 0 ? d : a.time.localeCompare(b.time);
    });
    return items.slice(0, 6);
  }, [appointments, openTasks, todayStr]);

  const filteredOverviewClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    if (!q) return businesses;
    return businesses.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.clientName.toLowerCase().includes(q) ||
        (b.selectedServiceName || '').toLowerCase().includes(q)
    );
  }, [businesses, clientSearch]);

  const recentActivity = useMemo(() => {
    type ActivityEntry = {
      id: string;
      label: string;
      detail: string;
      businessId: string;
      businessName: string;
      tab:
        | 'tasks'
        | 'appointments'
        | 'payments'
        | 'messages'
        | 'updates';
      timestamp: number;
      tone: 'blue' | 'emerald' | 'amber' | 'slate';
    };
    const feed: ActivityEntry[] = [];

    for (const n of notifications) {
      feed.push({
        id: `notif_${n.id}`,
        label:
          n.newStatus === 'Completed'
            ? 'Task completed'
            : n.newStatus === 'Awaiting Feedback'
              ? 'Waiting for review'
              : 'Task in progress',
        detail: n.taskTitle,
        businessId: n.businessId,
        businessName: n.businessName,
        tab: 'updates',
        timestamp: getTimestampMillis(n.createdAt),
        tone:
          n.newStatus === 'Completed'
            ? 'emerald'
            : n.newStatus === 'Awaiting Feedback'
              ? 'amber'
              : 'blue',
      });
    }

    for (const m of messages) {
      feed.push({
        id: `msg_${m.id}`,
        label:
          m.senderRole === 'client'
            ? 'New client message'
            : m.messageType === 'deliverable'
              ? 'Deliverable shared'
              : 'Message sent',
        detail: m.attachmentLabel || m.body,
        businessId: m.businessId,
        businessName: m.businessName,
        tab: 'messages',
        timestamp: getTimestampMillis(m.createdAt),
        tone: m.senderRole === 'client' ? 'blue' : 'slate',
      });
    }

    for (const p of payments) {
      feed.push({
        id: `pay_${p.id}`,
        label:
          p.status === 'Paid'
            ? 'Payment received'
            : p.status === 'Failed'
              ? 'Payment failed'
              : 'Invoice pending',
        detail: `${formatCurrencyAmount(p.amount, p.currency)} · ${p.paymentMethod}`,
        businessId: p.businessId,
        businessName: p.businessName,
        tab: 'payments',
        timestamp: Math.max(
          getTimestampMillis(p.updatedAt),
          getTimestampMillis(p.createdAt)
        ),
        tone:
          p.status === 'Paid'
            ? 'emerald'
            : p.status === 'Failed'
              ? 'amber'
              : 'amber',
      });
    }

    for (const a of appointments) {
      feed.push({
        id: `appt_${a.id}`,
        label:
          a.status === 'Requested'
            ? 'Consultation requested'
            : `Meeting ${a.status.toLowerCase()}`,
        detail: `${a.title} · ${a.scheduledDate}`,
        businessId: a.businessId,
        businessName: a.businessName,
        tab: 'appointments',
        timestamp: Math.max(
          getTimestampMillis(a.updatedAt),
          getTimestampMillis(a.createdAt)
        ),
        tone: a.status === 'Requested' ? 'amber' : 'slate',
      });
    }

    feed.sort((a, b) => b.timestamp - a.timestamp);
    return feed.slice(0, 8);
  }, [notifications, messages, payments, appointments]);

  const urgentOverviewMessages = useMemo(() => {
    return [...messages]
      .sort((a, b) => {
        const aUrgent = a.senderRole === 'client' && !a.readByRecipient ? 0 : 1;
        const bUrgent = b.senderRole === 'client' && !b.readByRecipient ? 0 : 1;
        if (aUrgent !== bUrgent) return aUrgent - bUrgent;
        return getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt);
      })
      .slice(0, 5);
  }, [messages]);

  const urgentOverviewPayments = useMemo(() => {
    const rank = (status: PaymentStatus) =>
      status === 'Failed' ? 0 : status === 'Pending' ? 1 : status === 'Paid' ? 2 : 3;
    return [...payments]
      .sort((a, b) => {
        const r = rank(a.status) - rank(b.status);
        if (r !== 0) return r;
        return b.paidDate.localeCompare(a.paidDate);
      })
      .slice(0, 5);
  }, [payments]);

  const mostRecentActiveBusiness = useMemo(() => {
    const pool = ownerBusinesses.length > 0 ? ownerBusinesses : businesses;
    if (pool.length === 0) return null;

    const nonArchived = pool.filter((b) => b.status !== 'Archived');
    const candidates = nonArchived.length > 0 ? nonArchived : pool;

    const latestByBiz = new Map<string, number>();
    for (const b of candidates) {
      latestByBiz.set(
        b.id,
        Math.max(getTimestampMillis(b.updatedAt), getTimestampMillis(b.createdAt))
      );
    }

    const bump = (bizId: string, ts: number) => {
      const prev = latestByBiz.get(bizId);
      if (prev !== undefined && ts > prev) {
        latestByBiz.set(bizId, ts);
      }
    };

    for (const t of tasks) {
      bump(t.businessId, Math.max(getTimestampMillis(t.updatedAt), getTimestampMillis(t.createdAt)));
    }
    for (const m of messages) {
      bump(m.businessId, Math.max(getTimestampMillis(m.updatedAt), getTimestampMillis(m.createdAt)));
    }
    for (const a of appointments) {
      bump(a.businessId, Math.max(getTimestampMillis(a.updatedAt), getTimestampMillis(a.createdAt)));
    }
    for (const p of payments) {
      bump(p.businessId, Math.max(getTimestampMillis(p.updatedAt), getTimestampMillis(p.createdAt)));
    }
    for (const n of needs) {
      bump(n.businessId, Math.max(getTimestampMillis(n.updatedAt), getTimestampMillis(n.createdAt)));
    }

    return [...candidates].sort((a, b) => {
      const diff = (latestByBiz.get(b.id) ?? 0) - (latestByBiz.get(a.id) ?? 0);
      if (diff !== 0) return diff;
      const aActive = a.status === 'Active' ? 0 : 1;
      const bActive = b.status === 'Active' ? 0 : 1;
      if (aActive !== bActive) return aActive - bActive;
      return a.name.localeCompare(b.name);
    })[0];
  }, [ownerBusinesses, businesses, tasks, messages, appointments, payments, needs]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthNotice(null);
    setSigningIn(true);
    try {
      await signInWithGoogleBasic();
    } catch (err) {
      setAuthError(getFriendlyAuthErrorMessage(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleConnectGoogleWorkspace = async (
    service: GoogleWorkspaceService | 'all' = 'all'
  ) => {
    setAuthError(null);
    setSigningIn(true);
    try {
      const res = await connectGoogleWorkspace(service);
      setGmailToken(res.accessToken);
      setGrantedServices(res.grantedServices);
      setGoogleTokenExpired(false);
      setWsReconnectDismissed(false);
      try {
        window.localStorage.setItem(getWorkspaceHintKey(res.user.uid), '1');
      } catch {
        // Ignore storage errors
      }
      if (res.accessToken) {
        const label =
          service === 'gmail'
            ? 'Gmail'
            : service === 'calendar'
              ? 'Google Calendar'
              : service === 'docs'
                ? 'Google Docs & Drive'
                : service === 'sheets'
                  ? 'Google Sheets & Drive'
                  : 'Google Workspace';
        showToast(`${label} connected`);
      }
      return res.accessToken;
    } catch (err) {
      const message = getFriendlyAuthErrorMessage(err);
      showToast(message);
      return null;
    } finally {
      setSigningIn(false);
    }
  };

  const handleEmailPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    const cleanEmail = authEmail.trim();
    if (!cleanEmail) {
      setAuthError('Please enter your email address.');
      return;
    }

    setSigningIn(true);
    try {
      if (authMode === 'reset') {
        await sendClientPasswordResetEmail(cleanEmail);
        setAuthNotice(
          `Password reset link sent to ${cleanEmail}. Check your inbox and spam folder.`
        );
        setAuthMode('signin');
        return;
      }

      if (!authPassword || authPassword.length < 6) {
        setAuthError('Password must be at least 6 characters.');
        return;
      }

      if (authMode === 'signup') {
        const createdUser = await signUpClientWithEmailPassword(
          cleanEmail,
          authPassword,
          authDisplayName.trim()
        );
        setUser(createdUser);
        setEmailVerifiedState(Boolean(createdUser.emailVerified));
        setAuthNotice(
          `Verification link sent to ${cleanEmail}. Verify your email to unlock your workspace.`
        );
      } else {
        const signedIn = await signInClientWithEmailPassword(cleanEmail, authPassword);
        setUser(signedIn);
        setEmailVerifiedState(Boolean(signedIn.emailVerified));
        if (signedIn.emailVerified) {
          await syncSignedInUserProfile(signedIn);
        }
      }
    } catch (err) {
      setAuthError(getFriendlyAuthErrorMessage(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleResendVerification = async () => {
    setAuthError(null);
    setAuthNotice(null);
    setVerificationBusy(true);
    try {
      await resendClientVerificationEmail();
      setAuthNotice(
        `Sent a new verification link to ${user?.email || 'your email'}.`
      );
    } catch (err) {
      setAuthError(getFriendlyAuthErrorMessage(err));
    } finally {
      setVerificationBusy(false);
    }
  };

  const handleCheckEmailVerified = async () => {
    setAuthError(null);
    setAuthNotice(null);
    setVerificationBusy(true);
    try {
      const refreshed = await reloadCurrentUser();
      if (refreshed?.emailVerified) {
        await refreshed.getIdToken(true);
        setUser(refreshed);
        setEmailVerifiedState(true);
        await syncSignedInUserProfile(refreshed);
        showToast('Email verified! Loading your Deskline workspace.');
      } else {
        setAuthError(
          'Your email is not verified yet. Open the verification link in your inbox, then click I Verified My Email.'
        );
      }
    } catch (err) {
      setAuthError(getFriendlyAuthErrorMessage(err));
    } finally {
      setVerificationBusy(false);
    }
  };

  const handleSignOut = async () => {
    const prevUid = user?.uid;
    await signOut(auth);
    clearCachedAccessToken();
    if (prevUid) {
      try {
        window.localStorage.removeItem(getWorkspaceHintKey(prevUid));
      } catch {
        // Ignore storage errors
      }
    }
    setGmailToken(null);
    setGrantedServices([]);
    setGoogleTokenExpired(false);
    setWsReconnectDismissed(false);
    setEmailVerifiedState(false);
    setOwnerServices([]);
    setActiveServices([]);
    setOwnerBusinesses([]);
    setClientBusinesses([]);
    setPlatformUsers([]);
    setPlatformAdmins([]);
    setActiveTimer(null);
    setSelectedBusinessId(null);
    setPreviewBusinessId(null);
    setWorkspaceMode('va');
    setNavSection('overview');
    setPublicPage('landing');
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.history.replaceState({}, '', '/');
    }
  };

  const handleStopTaskTimer = async (showFeedback = true) => {
    if (!activeTimer || !user) return;
    const targetTask = tasks.find((t) => t.id === activeTimer.taskId);
    const biz = targetTask
      ? businesses.find((b) => b.id === targetTask.businessId)
      : null;
    if (!targetTask || !biz) {
      setActiveTimer(null);
      return;
    }

    const elapsedMs = Math.max(0, Date.now() - activeTimer.startedAtMs);
    const loggedDelta = Math.max(
      0.02,
      Math.round((elapsedMs / 3600000) * 100) / 100
    );
    const entryId = `time_${crypto.randomUUID().replace(/-/g, '')}`;
    const todayIso = formatLocalIsoDate(new Date());

    setTimerSavingId(targetTask.id);
    try {
      await setDoc(doc(db, 'timeEntries', entryId), {
        id: entryId,
        businessId: biz.id,
        businessName: sanitizeText(biz.name, BLUEPRINT_LIMITS.nameMax),
        taskId: targetTask.id,
        taskTitle: sanitizeText(targetTask.title, BLUEPRINT_LIMITS.titleMax),
        ownerId: biz.ownerId || user.uid,
        clientEmail: normalizeEmail(biz.clientEmail),
        hours: clampNumber(loggedDelta, 0.01, 1000),
        loggedDate: todayIso,
        source: 'timer',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const nextTaskHours = clampNumber(
        Math.round(((targetTask.loggedHours || 0) + loggedDelta) * 100) / 100,
        0,
        1000
      );
      await updateDoc(doc(db, 'tasks', targetTask.id), {
        loggedHours: nextTaskHours,
        updatedAt: serverTimestamp(),
      });

      if (biz.status !== 'Archived' || isSuperAdmin) {
        const nextBizHours = clampNumber(
          Math.round(((biz.hoursLoggedMonthly || 0) + loggedDelta) * 100) / 100,
          0,
          10000
        );
        await updateDoc(doc(db, 'businesses', biz.id), {
          hoursLoggedMonthly: nextBizHours,
          updatedAt: serverTimestamp(),
        });
      }

      setActiveTimer(null);
      if (showFeedback) {
        showToast(`Logged ${loggedDelta.toFixed(2)}h to "${targetTask.title}"`);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `timeEntries/${entryId}`);
    } finally {
      setTimerSavingId(null);
    }
  };

  const handleStartTaskTimer = async (task: Task) => {
    if (!user || timerSavingId) return;
    if (activeTimer?.taskId === task.id) return;
    if (activeTimer) {
      await handleStopTaskTimer(true);
    }
    setActiveTimer({
      taskId: task.id,
      taskTitle: task.title,
      businessId: task.businessId,
      businessName: task.businessName,
      startedAtMs: Date.now(),
    });
    showToast(`Timer started for "${task.title}"`);
  };

  const handleConfirmGmailAction = async (finalAction: PendingGmailAction) => {
    let token = gmailServiceToken;
    if (!token) {
      token = await handleConnectGoogleWorkspace('gmail');
    }
    if (!token) {
      showToast('Please connect your Gmail account to use Gmail.');
      return;
    }

    try {
      if (finalAction.actionType === 'send_email') {
        await sendGmailMessage(token, {
          to: finalAction.to,
          subject: finalAction.subject,
          body: finalAction.body,
          threadId: finalAction.threadId,
        });
        if (pendingGmailNotificationId) {
          await updateDoc(doc(db, 'notifications', pendingGmailNotificationId), {
            deliveryMode: 'email_and_portal',
            deliveryDetail: sanitizeText(
              `Sent via Gmail to ${finalAction.to} and published to Shared Client Portal.`,
              BLUEPRINT_LIMITS.deliveryDetailMax
            ),
            updatedAt: serverTimestamp(),
          });
          setPendingGmailNotificationId(null);
        }
        showToast(`Email sent via Gmail to ${finalAction.to}`);
      } else if (finalAction.actionType === 'create_draft') {
        await createGmailDraft(token, {
          to: finalAction.to,
          subject: finalAction.subject,
          body: finalAction.body,
          threadId: finalAction.threadId,
        });
        showToast(`Draft saved in Gmail for ${finalAction.to}`);
      } else if (finalAction.actionType === 'trash_message' && finalAction.messageId) {
        await trashGmailMessage(token, finalAction.messageId);
        setGmailRefreshKey((k) => k + 1);
        showToast('Email moved to Gmail Trash');
      }
    } catch (err) {
      if (err instanceof GmailAuthExpiredError) {
        clearCachedAccessToken('gmail');
        setGrantedServices(getGrantedWorkspaceServices());
        if (getGrantedWorkspaceServices().length === 0) {
          setGmailToken(null);
        }
        setGoogleTokenExpired(true);
      }
      showToast(err instanceof Error ? err.message : 'Gmail action failed.');
    }
  };

  const handleConfirmCalendarAction = async (
    finalAction: PendingCalendarAction
  ) => {
    let token = calendarServiceToken;
    if (!token) {
      token = await handleConnectGoogleWorkspace('calendar');
    }
    if (!token) {
      showToast('Please connect Google Calendar to manage Calendar events.');
      return;
    }

    try {
      if (finalAction.actionType === 'create_event') {
        const created = await createGoogleCalendarEvent(token, {
          summary: finalAction.summary,
          date: finalAction.date,
          time: finalAction.time,
          durationMinutes: finalAction.durationMinutes,
          description: finalAction.description,
          location: finalAction.location,
          attendeeEmail: finalAction.attendeeEmail,
          createMeetLink: Boolean(finalAction.createGoogleMeet),
        });
        if (finalAction.appointmentId && created.hangoutLink) {
          await updateDoc(doc(db, 'appointments', finalAction.appointmentId), {
            meetingLink: sanitizeText(created.hangoutLink, BLUEPRINT_LIMITS.urlMax),
            updatedAt: serverTimestamp(),
          });
        }
        setCalendarRefreshKey((k) => k + 1);
        showToast(
          created.hangoutLink
            ? `Added "${created.summary}" to Google Calendar with Meet link`
            : `Added "${created.summary}" to Google Calendar`
        );
      } else if (
        finalAction.actionType === 'delete_event' &&
        finalAction.eventId
      ) {
        await deleteGoogleCalendarEvent(token, finalAction.eventId);
        setCalendarRefreshKey((k) => k + 1);
        showToast('Removed event from Google Calendar');
      }
    } catch (err) {
      if (err instanceof GoogleCalendarAuthExpiredError) {
        clearCachedAccessToken('calendar');
        setGrantedServices(getGrantedWorkspaceServices());
        if (getGrantedWorkspaceServices().length === 0) {
          setGmailToken(null);
        }
        setGoogleTokenExpired(true);
      }
      showToast(
        err instanceof Error ? err.message : 'Google Calendar action failed.'
      );
    }
  };

  const handleConfirmDocsAction = async (finalAction: PendingDocsAction) => {
    let token = docsServiceToken;
    if (!token) {
      token = await handleConnectGoogleWorkspace('docs');
    }
    if (!token) {
      showToast('Please connect Google Docs & Drive to manage documents.');
      return;
    }

    try {
      if (finalAction.actionType === 'create_doc') {
        const created = await createGoogleDoc(
          token,
          finalAction.title,
          finalAction.content
        );
        setDocsRefreshKey((k) => k + 1);
        showToast(`Created Google Doc "${created.title}"`);
      } else if (
        finalAction.actionType === 'append_doc' &&
        finalAction.documentId
      ) {
        const updated = await appendGoogleDocText(
          token,
          finalAction.documentId,
          finalAction.content
        );
        setDocsRefreshKey((k) => k + 1);
        showToast(`Updated Google Doc "${updated.title}"`);
      }
    } catch (err) {
      if (err instanceof GoogleDocsAuthExpiredError) {
        clearCachedAccessToken('docs');
        setGrantedServices(getGrantedWorkspaceServices());
        if (getGrantedWorkspaceServices().length === 0) {
          setGmailToken(null);
        }
        setGoogleTokenExpired(true);
      }
      showToast(
        err instanceof Error ? err.message : 'Google Docs action failed.'
      );
    }
  };

  const handleConfirmSheetsAction = async (
    finalAction: PendingSheetsAction
  ) => {
    let token = sheetsServiceToken;
    if (!token) {
      token = await handleConnectGoogleWorkspace('sheets');
    }
    if (!token) {
      showToast('Please connect Google Sheets & Drive to create spreadsheets.');
      return;
    }

    try {
      if (finalAction.actionType === 'create_sheet') {
        const created = await createGoogleSheet(
          token,
          finalAction.title,
          finalAction.tabTitle,
          finalAction.headerColumns
        );
        setSheetsRefreshKey((k) => k + 1);
        showToast(`Created Google Sheet "${created.title}"`);
      }
    } catch (err) {
      if (err instanceof GoogleSheetsAuthExpiredError) {
        clearCachedAccessToken('sheets');
        setGrantedServices(getGrantedWorkspaceServices());
        if (getGrantedWorkspaceServices().length === 0) {
          setGmailToken(null);
        }
        setGoogleTokenExpired(true);
      }
      showToast(
        err instanceof Error ? err.message : 'Google Sheets action failed.'
      );
    }
  };

  const promptGmailForNotification = (notification: StatusNotification) => {
    setPendingGmailNotificationId(notification.id);
    setPendingGmailAction({
      actionType: 'send_email',
      to: notification.clientEmail,
      subject: notification.subject,
      body: notification.messageBody,
      contextLabel: `Task "${notification.taskTitle}" changed from ${notification.previousStatus} to ${notification.newStatus}. Confirm sending this update via your Gmail account.`,
    });
  };

  const syncMilestoneOnTaskChange = async (
    task: Task,
    nextStatus: TaskStatus
  ) => {
    if (!task.milestoneId) return;
    const ms = milestones.find((m) => m.id === task.milestoneId);
    if (!ms || (!isSuperAdmin && ms.ownerId !== user?.uid)) return;

    const linked = tasks
      .filter((t) => t.milestoneId === ms.id)
      .map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t));
    if (linked.length === 0) return;

    const allDone = linked.every((t) => t.status === 'Completed');
    const anyActive = linked.some(
      (t) =>
        t.status === 'In Progress' ||
        t.status === 'Awaiting Feedback' ||
        t.status === 'Completed'
    );

    const nextMilestoneStatus: MilestoneStatus = allDone
      ? 'Completed'
      : ms.status === 'At Risk'
        ? 'At Risk'
        : anyActive
          ? 'In Progress'
          : 'Planned';

    if (nextMilestoneStatus !== ms.status) {
      try {
        await updateDoc(doc(db, 'milestones', ms.id), {
          status: nextMilestoneStatus,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `milestones/${ms.id}`);
      }
    }
  };

  const handleTaskStatusChange = async (task: Task, nextStatus: TaskStatus) => {
    if (!user || task.status === nextStatus) return;
    const previousStatus = task.status;
    const business = businesses.find((b) => b.id === task.businessId);
    const shouldNotify =
      Boolean(business) &&
      (isSuperAdmin || task.ownerId === user.uid) &&
      isNotifiableStatus(nextStatus) &&
      shouldTriggerAutomatedNotification(nextStatus, business!, automationSettings);

    try {
      await updateDoc(doc(db, 'tasks', task.id), {
        status: nextStatus,
        lastNotifiedStatus: shouldNotify ? nextStatus : task.lastNotifiedStatus ?? '',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `tasks/${task.id}`);
    }

    await syncMilestoneOnTaskChange(task, nextStatus);

    if (shouldNotify && business && isNotifiableStatus(nextStatus)) {
      const portalUrl = `${window.location.origin}/?portal=${business.id}`;
      const result = await triggerTaskStatusNotification({
        task,
        business,
        previousStatus,
        newStatus: nextStatus,
        settings: automationSettings,
        portalUrl,
      });
      if (!result.emailDispatched && gmailServiceToken) {
        promptGmailForNotification(result.notification);
      }
      showToast(
        result.emailDispatched
          ? `Emailed ${business.clientName} (${business.clientEmail}): "${task.title}" → ${nextStatus}`
          : `Client portal updated for ${business.clientName}: "${task.title}" → ${nextStatus}`
      );
    } else {
      showToast(`Updated "${task.title}" to ${nextStatus}`);
    }
  };

  const handleSaveBusiness = async (data: {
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
    retainerHoursMonthly: number;
    hoursLoggedMonthly: number;
    status: BusinessStatus;
    summaryNotes: string;
    autoNotifyOnProgress: boolean;
    autoNotifyOnFeedback: boolean;
    autoNotifyOnCompleted: boolean;
    selectedServiceId?: string;
    selectedServiceName?: string;
    billingCycle?: BillingCycle;
    billingCurrency?: CurrencyCode;
  }) => {
    if (!user) return;
    const cleanEmail = normalizeEmail(data.clientEmail);
    const cleanName = sanitizeText(data.name, BLUEPRINT_LIMITS.nameMax);
    const cleanClientWhatsapp = sanitizeText(
      data.clientWhatsapp ?? '',
      BLUEPRINT_LIMITS.phoneMax
    );
    const cleanVaWhatsapp = sanitizeText(
      data.vaWhatsapp ?? '',
      BLUEPRINT_LIMITS.phoneMax
    );
    const cleanMetricoolUrl = sanitizeText(
      data.metricoolUrl ?? '',
      BLUEPRINT_LIMITS.urlMax
    );
    const cleanMetricoolBrandName = sanitizeText(
      data.metricoolBrandName ?? '',
      BLUEPRINT_LIMITS.nameMax
    );
    const cleanMetricoolChannels = sanitizeText(
      data.metricoolChannels ?? '',
      BLUEPRINT_LIMITS.channelsMax
    );
    const cleanMetricoolStatus: MetricoolStatus =
      data.metricoolStatus ??
      (isValidHttpUrl(cleanMetricoolUrl) ? 'Connected' : 'Needs Setup');

    if (editingBusiness) {
      const path = `businesses/${editingBusiness.id}`;
      const cleanClientName = sanitizeText(data.clientName, BLUEPRINT_LIMITS.nameMax);
      const emailChanged = cleanEmail !== editingBusiness.clientEmail;
      const nameChanged = cleanName !== editingBusiness.name;
      const clientNameChanged = cleanClientName !== editingBusiness.clientName;

      try {
        await updateDoc(doc(db, 'businesses', editingBusiness.id), {
          name: cleanName,
          industry: sanitizeText(data.industry, BLUEPRINT_LIMITS.industryMax),
          clientName: cleanClientName,
          clientEmail: cleanEmail,
          clientWhatsapp: cleanClientWhatsapp,
          vaWhatsapp: cleanVaWhatsapp,
          metricoolUrl: cleanMetricoolUrl,
          metricoolBrandName: cleanMetricoolBrandName,
          metricoolChannels: cleanMetricoolChannels,
          metricoolStatus: cleanMetricoolStatus,
          retainerHoursMonthly: clampNumber(data.retainerHoursMonthly, 0, 10000),
          hoursLoggedMonthly: clampNumber(data.hoursLoggedMonthly, 0, 10000),
          status: data.status,
          summaryNotes: sanitizeText(data.summaryNotes, BLUEPRINT_LIMITS.notesMax),
          autoNotifyOnProgress: data.autoNotifyOnProgress,
          autoNotifyOnFeedback: data.autoNotifyOnFeedback,
          autoNotifyOnCompleted: data.autoNotifyOnCompleted,
          selectedServiceId: sanitizeText(
            data.selectedServiceId ?? '',
            BLUEPRINT_LIMITS.idMax
          ),
          selectedServiceName: sanitizeText(
            data.selectedServiceName ?? '',
            BLUEPRINT_LIMITS.nameMax
          ),
          billingCycle: data.billingCycle ?? 'monthly',
          billingCurrency:
            data.billingCurrency ?? editingBusiness.billingCurrency ?? 'KES',
          updatedAt: serverTimestamp(),
        });

        if (emailChanged || nameChanged || clientNameChanged) {
          const ops: Array<{
            col: string;
            id: string;
            fields: Record<string, unknown>;
          }> = [];
          const sharedIdentity = {
            clientEmail: cleanEmail,
            businessName: cleanName,
            updatedAt: serverTimestamp(),
          };

          for (const t of ownerTasks) {
            if (t.businessId === editingBusiness.id) {
              ops.push({ col: 'tasks', id: t.id, fields: sharedIdentity });
            }
          }
          for (const m of ownerMilestones) {
            if (m.businessId === editingBusiness.id) {
              ops.push({ col: 'milestones', id: m.id, fields: sharedIdentity });
            }
          }
          for (const n of ownerNeeds) {
            if (n.businessId === editingBusiness.id && n.status !== 'Archived') {
              ops.push({ col: 'needs', id: n.id, fields: sharedIdentity });
            }
          }
          for (const a of ownerAppointments) {
            if (a.businessId === editingBusiness.id) {
              ops.push({
                col: 'appointments',
                id: a.id,
                fields: { ...sharedIdentity, clientName: cleanClientName },
              });
            }
          }
          for (const p of ownerPayments) {
            if (p.businessId === editingBusiness.id && p.status !== 'Refunded') {
              ops.push({
                col: 'payments',
                id: p.id,
                fields: { ...sharedIdentity, clientName: cleanClientName },
              });
            }
          }
          for (const notif of ownerNotifications) {
            if (notif.businessId === editingBusiness.id) {
              ops.push({
                col: 'notifications',
                id: notif.id,
                fields: { ...sharedIdentity, clientName: cleanClientName },
              });
            }
          }
          for (const msg of ownerMessages) {
            if (msg.businessId === editingBusiness.id) {
              ops.push({ col: 'messages', id: msg.id, fields: sharedIdentity });
            }
          }
          for (const acc of ownerSocialAccounts) {
            if (acc.businessId === editingBusiness.id) {
              ops.push({ col: 'socialAccounts', id: acc.id, fields: sharedIdentity });
            }
          }
          for (const item of ownerVaWorkItems) {
            if (item.businessId === editingBusiness.id) {
              ops.push({ col: 'vaWorkItems', id: item.id, fields: sharedIdentity });
            }
          }
          for (const store of ownerEcommerceStores) {
            if (store.businessId === editingBusiness.id) {
              ops.push({ col: 'ecommerceStores', id: store.id, fields: sharedIdentity });
            }
          }
          for (const item of ownerAccessChecklist) {
            if (item.businessId === editingBusiness.id) {
              ops.push({
                col: 'accessChecklistItems',
                id: item.id,
                fields: sharedIdentity,
              });
            }
          }

          for (let i = 0; i < ops.length; i += 450) {
            const batch = writeBatch(db);
            for (const op of ops.slice(i, i + 450)) {
              batch.update(doc(db, op.col, op.id), op.fields);
            }
            await batch.commit();
          }
        }

        showToast(`Saved changes to ${cleanName}`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    } else {
      const id = `biz_${crypto.randomUUID().replace(/-/g, '')}`;
      const path = `businesses/${id}`;
      try {
        await setDoc(doc(db, 'businesses', id), {
          id,
          ownerId: user.uid,
          name: cleanName,
          industry: sanitizeText(data.industry, BLUEPRINT_LIMITS.industryMax),
          clientName: sanitizeText(data.clientName, BLUEPRINT_LIMITS.nameMax),
          clientEmail: cleanEmail,
          clientWhatsapp: cleanClientWhatsapp,
          vaWhatsapp: cleanVaWhatsapp,
          metricoolUrl: cleanMetricoolUrl,
          metricoolBrandName: cleanMetricoolBrandName,
          metricoolChannels: cleanMetricoolChannels,
          metricoolStatus: cleanMetricoolStatus,
          retainerHoursMonthly: clampNumber(data.retainerHoursMonthly, 0, 10000),
          hoursLoggedMonthly: clampNumber(data.hoursLoggedMonthly, 0, 10000),
          status: data.status,
          summaryNotes: sanitizeText(data.summaryNotes, BLUEPRINT_LIMITS.notesMax),
          autoNotifyOnProgress: data.autoNotifyOnProgress,
          autoNotifyOnFeedback: data.autoNotifyOnFeedback,
          autoNotifyOnCompleted: data.autoNotifyOnCompleted,
          selectedServiceId: sanitizeText(
            data.selectedServiceId ?? '',
            BLUEPRINT_LIMITS.idMax
          ),
          selectedServiceName: sanitizeText(
            data.selectedServiceName ?? '',
            BLUEPRINT_LIMITS.nameMax
          ),
          billingCycle: data.billingCycle ?? 'monthly',
          billingCurrency: data.billingCurrency ?? 'KES',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setSelectedBusinessId(id);
        setNavSection('business');
        showToast(`Created business workspace: ${cleanName}`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    }
  };

  const handleUpdateClientDetails = async (
    targetBusiness: Business,
    data: EditClientFormData
  ) => {
    if (!user) return;
    const path = `businesses/${targetBusiness.id}`;
    const cleanName = sanitizeText(data.name, BLUEPRINT_LIMITS.nameMax);
    const cleanClientName = sanitizeText(data.clientName, BLUEPRINT_LIMITS.nameMax);
    const cleanEmail = normalizeEmail(data.clientEmail);
    const emailChanged = cleanEmail !== targetBusiness.clientEmail;
    const nameChanged = cleanName !== targetBusiness.name;
    const clientNameChanged = cleanClientName !== targetBusiness.clientName;

    try {
      const bizRef = doc(db, 'businesses', targetBusiness.id);

      // Archived records only allow unarchiving first per Firestore security rules
      if (targetBusiness.status === 'Archived' && data.status !== 'Archived') {
        await updateDoc(bizRef, {
          status: data.status,
          updatedAt: serverTimestamp(),
        });
      }

      if (data.status !== 'Archived' || targetBusiness.status !== 'Archived') {
        await updateDoc(bizRef, {
          name: cleanName,
          industry: sanitizeText(data.industry, BLUEPRINT_LIMITS.industryMax),
          clientName: cleanClientName,
          clientEmail: cleanEmail,
          clientWhatsapp: sanitizeText(
            data.clientWhatsapp ?? '',
            BLUEPRINT_LIMITS.phoneMax
          ),
          vaWhatsapp: sanitizeText(
            data.vaWhatsapp ?? '',
            BLUEPRINT_LIMITS.phoneMax
          ),
          metricoolUrl: sanitizeText(
            data.metricoolUrl ?? '',
            BLUEPRINT_LIMITS.urlMax
          ),
          metricoolBrandName: sanitizeText(
            data.metricoolBrandName ?? '',
            BLUEPRINT_LIMITS.nameMax
          ),
          metricoolChannels: sanitizeText(
            data.metricoolChannels ?? '',
            BLUEPRINT_LIMITS.channelsMax
          ),
          metricoolStatus: data.metricoolStatus ?? 'Needs Setup',
          retainerHoursMonthly: clampNumber(data.retainerHoursMonthly, 0, 10000),
          hoursLoggedMonthly: clampNumber(data.hoursLoggedMonthly, 0, 10000),
          status: data.status,
          summaryNotes: sanitizeText(data.summaryNotes, BLUEPRINT_LIMITS.notesMax),
          selectedServiceId: sanitizeText(
            data.selectedServiceId,
            BLUEPRINT_LIMITS.idMax
          ),
          selectedServiceName: sanitizeText(
            data.selectedServiceName,
            BLUEPRINT_LIMITS.nameMax
          ),
          billingCycle: data.billingCycle,
          billingCurrency:
            data.billingCurrency ?? targetBusiness.billingCurrency ?? 'KES',
          updatedAt: serverTimestamp(),
        });
      }

      if (emailChanged || nameChanged || clientNameChanged) {
        const ops: Array<{
          col: string;
          id: string;
          fields: Record<string, unknown>;
        }> = [];
        const sharedIdentity = {
          clientEmail: cleanEmail,
          businessName: cleanName,
          updatedAt: serverTimestamp(),
        };

        for (const t of ownerTasks) {
          if (t.businessId === targetBusiness.id) {
            ops.push({ col: 'tasks', id: t.id, fields: sharedIdentity });
          }
        }
        for (const m of ownerMilestones) {
          if (m.businessId === targetBusiness.id) {
            ops.push({ col: 'milestones', id: m.id, fields: sharedIdentity });
          }
        }
        for (const n of ownerNeeds) {
          if (n.businessId === targetBusiness.id && n.status !== 'Archived') {
            ops.push({ col: 'needs', id: n.id, fields: sharedIdentity });
          }
        }
        for (const a of ownerAppointments) {
          if (a.businessId === targetBusiness.id) {
            ops.push({
              col: 'appointments',
              id: a.id,
              fields: { ...sharedIdentity, clientName: cleanClientName },
            });
          }
        }
        for (const p of ownerPayments) {
          if (p.businessId === targetBusiness.id && p.status !== 'Refunded') {
            ops.push({
              col: 'payments',
              id: p.id,
              fields: { ...sharedIdentity, clientName: cleanClientName },
            });
          }
        }
        for (const notif of ownerNotifications) {
          if (notif.businessId === targetBusiness.id) {
            ops.push({
              col: 'notifications',
              id: notif.id,
              fields: { ...sharedIdentity, clientName: cleanClientName },
            });
          }
        }
        for (const msg of ownerMessages) {
          if (msg.businessId === targetBusiness.id) {
            ops.push({ col: 'messages', id: msg.id, fields: sharedIdentity });
          }
        }
        for (const acc of ownerSocialAccounts) {
          if (acc.businessId === targetBusiness.id) {
            ops.push({ col: 'socialAccounts', id: acc.id, fields: sharedIdentity });
          }
        }
        for (const item of ownerVaWorkItems) {
          if (item.businessId === targetBusiness.id) {
            ops.push({ col: 'vaWorkItems', id: item.id, fields: sharedIdentity });
          }
        }
        for (const store of ownerEcommerceStores) {
          if (store.businessId === targetBusiness.id) {
            ops.push({ col: 'ecommerceStores', id: store.id, fields: sharedIdentity });
          }
        }
        for (const item of ownerAccessChecklist) {
          if (item.businessId === targetBusiness.id) {
            ops.push({
              col: 'accessChecklistItems',
              id: item.id,
              fields: sharedIdentity,
            });
          }
        }

        for (let i = 0; i < ops.length; i += 450) {
          const batch = writeBatch(db);
          for (const op of ops.slice(i, i + 450)) {
            batch.update(doc(db, op.col, op.id), op.fields);
          }
          await batch.commit();
        }
      }

      showToast(`Updated contact & business details for ${cleanName}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleUpdateBusinessWhatsapp = async (
    targetBusiness: Business,
    clientWhatsapp: string,
    vaWhatsapp: string
  ) => {
    if (!user) return;
    if (targetBusiness.status === 'Archived' && !isSuperAdmin) {
      showToast('Restore this archived client before updating WhatsApp numbers.');
      return;
    }
    const path = `businesses/${targetBusiness.id}`;
    try {
      await updateDoc(doc(db, 'businesses', targetBusiness.id), {
        clientWhatsapp: sanitizeText(clientWhatsapp, BLUEPRINT_LIMITS.phoneMax),
        vaWhatsapp: sanitizeText(vaWhatsapp, BLUEPRINT_LIMITS.phoneMax),
        updatedAt: serverTimestamp(),
      });
      showToast(`Saved WhatsApp contact for ${targetBusiness.name}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleUpdateBusinessMetricool = async (
    targetBusiness: Business,
    data: {
      metricoolUrl: string;
      metricoolBrandName: string;
      metricoolChannels: string;
      metricoolStatus: MetricoolStatus;
    }
  ) => {
    if (!user) return;
    if (targetBusiness.status === 'Archived' && !isSuperAdmin) {
      showToast('Restore this archived client before updating Metricool settings.');
      return;
    }
    const path = `businesses/${targetBusiness.id}`;
    try {
      await updateDoc(doc(db, 'businesses', targetBusiness.id), {
        metricoolUrl: sanitizeText(data.metricoolUrl, BLUEPRINT_LIMITS.urlMax),
        metricoolBrandName: sanitizeText(
          data.metricoolBrandName,
          BLUEPRINT_LIMITS.nameMax
        ),
        metricoolChannels: sanitizeText(
          data.metricoolChannels,
          BLUEPRINT_LIMITS.channelsMax
        ),
        metricoolStatus: data.metricoolStatus,
        updatedAt: serverTimestamp(),
      });
      showToast(`Saved Metricool brand for ${targetBusiness.name}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleSaveSocialAccount = async (payload: SocialAccountFormPayload) => {
    if (!user) return;
    const biz = businesses.find((b) => b.id === payload.businessId);
    if (!biz) return;

    const cleanPlatform = sanitizeText(
      payload.platform,
      BLUEPRINT_LIMITS.platformMax
    );
    const cleanHandle = sanitizeText(payload.handle, BLUEPRINT_LIMITS.nameMax);
    const cleanProfileUrl = sanitizeText(
      payload.profileUrl,
      BLUEPRINT_LIMITS.urlMax
    );
    const cleanCadence = sanitizeText(
      payload.postingCadence,
      BLUEPRINT_LIMITS.cadenceMax
    );
    const cleanAccessMethod = sanitizeText(
      payload.accessMethod,
      BLUEPRINT_LIMITS.accessMethodMax
    );
    const cleanPillars = sanitizeText(
      payload.contentPillars,
      BLUEPRINT_LIMITS.contentPillarsMax
    );
    const cleanNotes = sanitizeText(payload.notes, BLUEPRINT_LIMITS.notesMax);
    const cleanLastPosted = sanitizeText(
      payload.lastPostedDate,
      BLUEPRINT_LIMITS.dateMax
    );
    const cleanFollowers = Math.round(
      clampNumber(payload.followersCount, 0, 1_000_000_000)
    );

    if (payload.id) {
      const path = `socialAccounts/${payload.id}`;
      try {
        await updateDoc(doc(db, 'socialAccounts', payload.id), {
          platform: cleanPlatform,
          handle: cleanHandle,
          profileUrl: cleanProfileUrl,
          status: payload.status,
          postingCadence: cleanCadence,
          followersCount: cleanFollowers,
          accessMethod: cleanAccessMethod,
          contentPillars: cleanPillars,
          notes: cleanNotes,
          lastPostedDate: cleanLastPosted,
          clientEmail: biz.clientEmail,
          businessName: biz.name,
          updatedAt: serverTimestamp(),
        });
        showToast(`Updated ${cleanPlatform} (${cleanHandle}) for ${biz.name}`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
      return;
    }

    const id = `soc_${crypto.randomUUID().replace(/-/g, '')}`;
    const path = `socialAccounts/${id}`;
    try {
      await setDoc(doc(db, 'socialAccounts', id), {
        id,
        businessId: biz.id,
        businessName: biz.name,
        ownerId: biz.ownerId,
        clientEmail: biz.clientEmail,
        platform: cleanPlatform,
        handle: cleanHandle,
        profileUrl: cleanProfileUrl,
        status: payload.status,
        postingCadence: cleanCadence,
        followersCount: cleanFollowers,
        accessMethod: cleanAccessMethod,
        contentPillars: cleanPillars,
        notes: cleanNotes,
        lastPostedDate: cleanLastPosted,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(`Added ${cleanPlatform} (${cleanHandle}) for ${biz.name}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleUpdateSocialAccountStatus = async (
    account: SocialAccount,
    status: SocialAccountStatus
  ) => {
    if (!user) return;
    const path = `socialAccounts/${account.id}`;
    try {
      await updateDoc(doc(db, 'socialAccounts', account.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      showToast(`${account.platform} (${account.handle}) → ${status}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleDeleteSocialAccount = async (account: SocialAccount) => {
    if (!user) return;
    const path = `socialAccounts/${account.id}`;
    try {
      await deleteDoc(doc(db, 'socialAccounts', account.id));
      showToast(`Removed ${account.platform} (${account.handle})`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleSaveMyContact = async (data: MyContactFormData) => {
    if (!user || !user.email) return;
    const path = `users/${user.uid}`;
    const userRef = doc(db, 'users', user.uid);
    const contactFields = {
      displayName: sanitizeText(data.displayName, BLUEPRINT_LIMITS.nameMax),
      businessName: sanitizeText(data.businessName, BLUEPRINT_LIMITS.nameMax),
      contactEmail: data.contactEmail.trim()
        ? normalizeEmail(data.contactEmail)
        : '',
      phone: sanitizeText(data.phone, BLUEPRINT_LIMITS.phoneMax),
      location: sanitizeText(data.location, BLUEPRINT_LIMITS.nameMax),
      website: sanitizeText(data.website, BLUEPRINT_LIMITS.urlMax),
      bio: sanitizeText(data.bio, BLUEPRINT_LIMITS.bioMax),
      updatedAt: serverTimestamp(),
    };
    try {
      const existingSnap = await getDoc(userRef);
      if (existingSnap.exists()) {
        await updateDoc(userRef, contactFields);
      } else {
        await setDoc(userRef, {
          uid: user.uid,
          email: normalizeEmail(user.email),
          photoUrl: sanitizeText(user.photoURL || '', BLUEPRINT_LIMITS.urlMax),
          rolePreference: 'va' as const,
          ...contactFields,
          createdAt: serverTimestamp(),
        });
      }
      showToast('Saved your contact information');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const commitDeleteRefs = async (
    refs: ReturnType<typeof doc>[],
    operationPath: string
  ) => {
    for (let i = 0; i < refs.length; i += 450) {
      const batch = writeBatch(db);
      for (const ref of refs.slice(i, i + 450)) {
        batch.delete(ref);
      }
      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, operationPath);
      }
    }
  };

  const CLIENT_CHILD_COLLECTIONS: readonly ClientChildCollectionName[] = [
    'tasks',
    'milestones',
    'needs',
    'appointments',
    'payments',
    'messages',
    'notifications',
    'timeEntries',
    'socialAccounts',
    'vaWorkItems',
    'ecommerceStores',
    'accessChecklistItems',
  ];

  const createClientBackupSnapshot = async (
    biz: Business,
    childDocs: Array<{
      collectionName: ClientChildCollectionName;
      docId: string;
      data: Record<string, unknown>;
    }>,
    reason: ClientBackupReason
  ): Promise<string> => {
    if (!user || !user.email) {
      throw new Error('Authentication required to save client backup.');
    }
    const backupId = `bkp_${crypto.randomUUID().replace(/-/g, '')}`;
    const counts: ClientBackupCounts = {
      tasks: 0,
      milestones: 0,
      needs: 0,
      appointments: 0,
      payments: 0,
      messages: 0,
      notifications: 0,
      timeEntries: 0,
      socialAccounts: 0,
      vaWorkItems: 0,
      ecommerceStores: 0,
      accessChecklistItems: 0,
    };
    for (const item of childDocs) {
      counts[item.collectionName] = (counts[item.collectionName] ?? 0) + 1;
    }

    const backupPayload = {
      id: backupId,
      businessId: biz.id,
      businessName: sanitizeText(biz.name || 'Client Business', BLUEPRINT_LIMITS.nameMax) || 'Client Business',
      clientName: sanitizeText(biz.clientName || 'Client', BLUEPRINT_LIMITS.nameMax) || 'Client',
      clientEmail: normalizeEmail(biz.clientEmail || user.email),
      ownerId: biz.ownerId,
      deletedByUid: user.uid,
      deletedByEmail: normalizeEmail(user.email),
      reason,
      businessData: serializeDocForBackup(biz as unknown as Record<string, unknown>),
      counts,
      totalRecords: childDocs.length,
      restoredAt: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(doc(db, 'clientBackups', backupId), backupPayload);

    for (let i = 0; i < childDocs.length; i += 450) {
      const batch = writeBatch(db);
      for (const item of childDocs.slice(i, i + 450)) {
        const candidateId = `${item.collectionName}_${item.docId}`;
        const recordId =
          candidateId.length <= 128 && BLUEPRINT_LIMITS.idPattern.test(candidateId)
            ? candidateId
            : `rec_${crypto.randomUUID().replace(/-/g, '')}`;
        batch.set(doc(db, 'clientBackups', backupId, 'records', recordId), {
          id: recordId,
          backupId,
          ownerId: biz.ownerId,
          businessId: biz.id,
          collectionName: item.collectionName,
          docId: item.docId,
          data: serializeDocForBackup(item.data),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }

    return backupId;
  };

  const fetchBackupRecords = async (backup: ClientBackup) => {
    const snap = await getDocs(
      isSuperAdmin
        ? collection(db, 'clientBackups', backup.id, 'records')
        : query(
            collection(db, 'clientBackups', backup.id, 'records'),
            where('ownerId', '==', user?.uid ?? '')
          )
    );
    return snap.docs.map((d) => ({
      ref: d.ref,
      record: d.data() as {
        id: string;
        collectionName: ClientChildCollectionName;
        docId: string;
        data: Record<string, unknown>;
      },
    }));
  };

  const handleRestoreClientBackup = async (backup: ClientBackup) => {
    if (!user) return;
    try {
      const stripNulls = (obj: Record<string, unknown>): Record<string, unknown> => {
        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(obj)) {
          if (v !== null && v !== undefined) {
            out[k] = v;
          }
        }
        return out;
      };

      const recordsWithRefs = await fetchBackupRecords(backup);
      const bizRef = doc(db, 'businesses', backup.businessId);
      const existingBizSnap = await getDoc(bizRef);

      let effectiveClientEmail = normalizeEmail(
        String(backup.businessData.clientEmail || backup.clientEmail)
      );
      let effectiveBusinessName =
        sanitizeText(
          String(backup.businessData.name || backup.businessName),
          BLUEPRINT_LIMITS.nameMax
        ) || backup.businessName;
      let effectiveOwnerId = backup.ownerId;

      if (!existingBizSnap.exists()) {
        const rawBiz = stripNulls(backup.businessData);
        delete rawBiz.createdAt;
        delete rawBiz.updatedAt;
        if (
          rawBiz.billingCycle !== 'monthly' &&
          rawBiz.billingCycle !== 'per_task' &&
          rawBiz.billingCycle !== 'per_hour'
        ) {
          delete rawBiz.billingCycle;
        }
        if (
          rawBiz.billingCurrency !== 'KES' &&
          rawBiz.billingCurrency !== 'USD'
        ) {
          delete rawBiz.billingCurrency;
        }
        if (
          rawBiz.billingCurrency !== 'KES' &&
          rawBiz.billingCurrency !== 'USD'
        ) {
          delete rawBiz.billingCurrency;
        }
        await setDoc(bizRef, {
          ...rawBiz,
          id: backup.businessId,
          ownerId: backup.ownerId,
          name: effectiveBusinessName,
          industry: sanitizeText(
            String(rawBiz.industry ?? ''),
            BLUEPRINT_LIMITS.industryMax
          ),
          clientName: sanitizeText(
            String(rawBiz.clientName || backup.clientName),
            BLUEPRINT_LIMITS.nameMax
          ),
          clientEmail: effectiveClientEmail,
          retainerHoursMonthly: clampNumber(
            Number(rawBiz.retainerHoursMonthly ?? 0),
            0,
            10000
          ),
          hoursLoggedMonthly: clampNumber(
            Number(rawBiz.hoursLoggedMonthly ?? 0),
            0,
            10000
          ),
          status:
            rawBiz.status === 'Active' ||
            rawBiz.status === 'Onboarding' ||
            rawBiz.status === 'Paused' ||
            rawBiz.status === 'Archived'
              ? rawBiz.status
              : 'Active',
          autoNotifyOnProgress: Boolean(rawBiz.autoNotifyOnProgress ?? true),
          autoNotifyOnFeedback: Boolean(rawBiz.autoNotifyOnFeedback ?? true),
          autoNotifyOnCompleted: Boolean(rawBiz.autoNotifyOnCompleted ?? true),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const liveBiz = existingBizSnap.data() as Business;
        effectiveClientEmail = normalizeEmail(
          liveBiz.clientEmail || effectiveClientEmail
        );
        effectiveBusinessName = liveBiz.name || effectiveBusinessName;
        effectiveOwnerId = liveBiz.ownerId || effectiveOwnerId;
      }

      const phaseTwoCols = new Set<ClientChildCollectionName>([
        'tasks',
        'milestones',
        'needs',
        'appointments',
        'payments',
        'messages',
        'socialAccounts',
        'vaWorkItems',
        'ecommerceStores',
        'accessChecklistItems',
      ]);
      const phaseThreeCols = new Set<ClientChildCollectionName>([
        'notifications',
        'timeEntries',
      ]);

      const phaseTwoItems = recordsWithRefs
        .map((item) => item.record)
        .filter((r) => phaseTwoCols.has(r.collectionName));
      const phaseThreeItems = recordsWithRefs
        .map((item) => item.record)
        .filter((r) => phaseThreeCols.has(r.collectionName));

      const restoredTaskIds = new Set<string>();
      for (const item of phaseTwoItems) {
        if (item.collectionName === 'tasks') {
          restoredTaskIds.add(item.docId);
        }
      }

      const writeMissingRecords = async (
        items: typeof phaseTwoItems,
        filterFn?: (item: (typeof phaseTwoItems)[number]) => Promise<boolean>
      ): Promise<number> => {
        const toWrite: Array<{
          ref: ReturnType<typeof doc>;
          payload: Record<string, unknown>;
        }> = [];

        for (const item of items) {
          if (filterFn && !(await filterFn(item))) {
            continue;
          }
          const targetRef = doc(db, item.collectionName, item.docId);
          const existingSnap = await getDoc(targetRef);
          if (!existingSnap.exists()) {
            const cleaned = stripNulls(item.data);
            delete cleaned.createdAt;
            delete cleaned.updatedAt;
            if (item.collectionName === 'vaWorkItems') {
              cleaned.vaType = normalizeVaType(String(cleaned.vaType ?? ''));
            }
            toWrite.push({
              ref: targetRef,
              payload: {
                ...cleaned,
                id: item.docId,
                businessId: backup.businessId,
                businessName: effectiveBusinessName,
                ownerId: effectiveOwnerId,
                clientEmail: effectiveClientEmail,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              },
            });
          }
        }

        for (let i = 0; i < toWrite.length; i += 450) {
          const batch = writeBatch(db);
          for (const entry of toWrite.slice(i, i + 450)) {
            batch.set(entry.ref, entry.payload);
          }
          await batch.commit();
        }
        return toWrite.length;
      };

      let restoredChildCount = 0;
      restoredChildCount += await writeMissingRecords(phaseTwoItems);
      restoredChildCount += await writeMissingRecords(
        phaseThreeItems,
        async (item) => {
          const taskId = String(item.data.taskId || '');
          if (!taskId) return false;
          if (restoredTaskIds.has(taskId)) return true;
          const taskSnap = await getDoc(doc(db, 'tasks', taskId));
          return taskSnap.exists();
        }
      );

      await updateDoc(doc(db, 'clientBackups', backup.id), {
        restoredAt: new Date().toISOString(),
        updatedAt: serverTimestamp(),
      });

      setSelectedBusinessId(backup.businessId);
      setNavSection('business');
      setBusinessTab('tasks');
      showToast(
        `Restored ${backup.businessName} (${restoredChildCount} child records)`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `clientBackups/${backup.id}`);
    }
  };

  const handleDownloadClientBackup = async (backup: ClientBackup) => {
    if (!user) return;
    try {
      const recordsWithRefs = await fetchBackupRecords(backup);
      const exportPayload = {
        exportedAt: new Date().toISOString(),
        backup: {
          id: backup.id,
          businessId: backup.businessId,
          businessName: backup.businessName,
          clientName: backup.clientName,
          clientEmail: backup.clientEmail,
          reason: backup.reason,
          counts: backup.counts,
          totalRecords: backup.totalRecords,
          restoredAt: backup.restoredAt || null,
          businessData: backup.businessData,
        },
        records: recordsWithRefs.map((r) => ({
          collection: r.record.collectionName,
          id: r.record.docId,
          data: r.record.data,
        })),
      };
      const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const slug =
        backup.businessName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'client';
      a.href = url;
      a.download = `${slug}-backup-${backup.id.slice(0, 12)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast(`Downloaded JSON backup for ${backup.businessName}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `clientBackups/${backup.id}`);
    }
  };

  const handleDeleteClientBackup = async (backup: ClientBackup) => {
    if (!user) return;
    const path = `clientBackups/${backup.id}`;
    try {
      const recordsWithRefs = await fetchBackupRecords(backup);
      await commitDeleteRefs(
        recordsWithRefs.map((r) => r.ref),
        `${path}/records`
      );
      await deleteDoc(doc(db, 'clientBackups', backup.id));
      showToast(`Permanently deleted backup for ${backup.businessName}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleToggleUserRolePreference = async (
    targetUser: UserProfile,
    nextRole: 'va' | 'client'
  ) => {
    if (!user || !isSuperAdmin) return;
    const path = `users/${targetUser.uid}`;
    try {
      await updateDoc(doc(db, 'users', targetUser.uid), {
        rolePreference: nextRole,
        updatedAt: serverTimestamp(),
      });
      showToast(
        `Updated ${targetUser.displayName} workspace mode to ${
          nextRole === 'va' ? 'VA Admin' : 'Client Portal'
        }`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleSetAdminRole = async (
    targetUser: UserProfile,
    nextAdminRole: AdminRoleType | 'none'
  ) => {
    if (!user || !isSuperAdmin) return;
    if (
      targetUser.uid === user.uid ||
      isBootstrappedSuperAdminEmail(targetUser.email)
    ) {
      return;
    }
    const path = `admins/${targetUser.uid}`;
    const adminRef = doc(db, 'admins', targetUser.uid);
    try {
      const existingSnap = await getDoc(adminRef);
      if (nextAdminRole === 'none') {
        if (existingSnap.exists()) {
          await deleteDoc(adminRef);
        }
        showToast(`Revoked admin access for ${targetUser.displayName}`);
      } else if (existingSnap.exists()) {
        await updateDoc(adminRef, {
          displayName: sanitizeText(targetUser.displayName, BLUEPRINT_LIMITS.nameMax),
          role: nextAdminRole,
          isActive: true,
          grantedByUid: user.uid,
          updatedAt: serverTimestamp(),
        });
        showToast(`Updated ${targetUser.displayName} to Super Admin`);
      } else {
        await setDoc(adminRef, {
          uid: targetUser.uid,
          email: normalizeEmail(targetUser.email),
          displayName: sanitizeText(targetUser.displayName, BLUEPRINT_LIMITS.nameMax),
          role: nextAdminRole,
          isActive: true,
          grantedByUid: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(`Granted Super Admin access to ${targetUser.displayName}`);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const handleSaveVaWorkItem = async (payload: {
    id?: string;
    businessId: string;
    vaType: VaType;
    title: string;
    deliverableTool: string;
    status: VaWorkStatus;
    priority: TaskPriority;
    dueDate: string;
    notes?: string;
  }) => {
    if (!user) return;
    const biz = businesses.find((b) => b.id === payload.businessId);
    if (!biz) return;

    const cleanTitle = sanitizeText(payload.title, BLUEPRINT_LIMITS.titleMax);
    const cleanTool = sanitizeText(payload.deliverableTool || 'Deskline Workspace', 80);
    const cleanDue = sanitizeText(payload.dueDate || '', BLUEPRINT_LIMITS.dateMax);
    const cleanNotes = sanitizeText(payload.notes || '', BLUEPRINT_LIMITS.notesMax);

    if (payload.id) {
      const path = `vaWorkItems/${payload.id}`;
      try {
        await updateDoc(doc(db, 'vaWorkItems', payload.id), {
          vaType: payload.vaType,
          title: cleanTitle,
          deliverableTool: cleanTool,
          status: payload.status,
          priority: payload.priority,
          dueDate: cleanDue,
          notes: cleanNotes,
          clientEmail: biz.clientEmail,
          businessName: biz.name,
          updatedAt: serverTimestamp(),
        });
        showToast(`Updated VA work item "${cleanTitle}"`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
      return;
    }

    const id = `vai_${crypto.randomUUID().replace(/-/g, '')}`;
    const path = `vaWorkItems/${id}`;
    try {
      await setDoc(doc(db, 'vaWorkItems', id), {
        id,
        businessId: biz.id,
        businessName: sanitizeText(biz.name, BLUEPRINT_LIMITS.nameMax),
        ownerId: biz.ownerId || user.uid,
        clientEmail: normalizeEmail(biz.clientEmail),
        vaType: payload.vaType,
        title: cleanTitle,
        deliverableTool: cleanTool,
        status: payload.status,
        priority: payload.priority,
        dueDate: cleanDue,
        notes: cleanNotes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(`Added VA work item "${cleanTitle}"`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleUpdateVaWorkItemStatus = async (
    item: VaWorkItem,
    status: VaWorkStatus
  ) => {
    if (!user) return;
    const path = `vaWorkItems/${item.id}`;
    try {
      await updateDoc(doc(db, 'vaWorkItems', item.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      showToast(`"${item.title}" → ${status}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleDeleteVaWorkItem = async (item: VaWorkItem) => {
    if (!user) return;
    const path = `vaWorkItems/${item.id}`;
    try {
      await deleteDoc(doc(db, 'vaWorkItems', item.id));
      showToast(`Removed "${item.title}"`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleSaveEcommerceStore = async (payload: {
    id?: string;
    businessId: string;
    platform: EcommercePlatform;
    storeName: string;
    storeUrl: string;
    adminEmail?: string;
    status: EcommerceStoreStatus;
    currency?: string;
    monthlyOrdersTarget?: number;
    notes?: string;
    lastSyncAt?: string;
    lastSyncSummary?: string;
  }) => {
    if (!user) return;
    const biz = businesses.find((b) => b.id === payload.businessId);
    if (!biz) return;

    const cleanStoreName = sanitizeText(payload.storeName, BLUEPRINT_LIMITS.nameMax);
    const cleanStoreUrl =
      sanitizeText(payload.storeUrl, BLUEPRINT_LIMITS.urlMax) || 'https://';
    const cleanAdminEmail = sanitizeText(payload.adminEmail ?? '', 200);
    const cleanCurrency = sanitizeText(payload.currency ?? 'USD', 10) || 'USD';
    const cleanTarget = Math.round(
      clampNumber(payload.monthlyOrdersTarget ?? 0, 0, 1_000_000)
    );
    const cleanLastSyncAt = sanitizeText(payload.lastSyncAt ?? '', 40);
    const cleanLastSyncSummary = sanitizeText(payload.lastSyncSummary ?? '', 500);
    const cleanNotes = sanitizeText(payload.notes ?? '', BLUEPRINT_LIMITS.notesMax);

    if (payload.id) {
      const path = `ecommerceStores/${payload.id}`;
      try {
        await updateDoc(doc(db, 'ecommerceStores', payload.id), {
          platform: payload.platform,
          storeName: cleanStoreName,
          storeUrl: cleanStoreUrl,
          adminEmail: cleanAdminEmail,
          status: payload.status,
          currency: cleanCurrency,
          monthlyOrdersTarget: cleanTarget,
          lastSyncAt: cleanLastSyncAt,
          lastSyncSummary: cleanLastSyncSummary,
          notes: cleanNotes,
          clientEmail: biz.clientEmail,
          businessName: biz.name,
          updatedAt: serverTimestamp(),
        });
        showToast(`Saved ${cleanStoreName}`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
      return;
    }

    const id = `ecom_${crypto.randomUUID().replace(/-/g, '')}`;
    const path = `ecommerceStores/${id}`;
    try {
      await setDoc(doc(db, 'ecommerceStores', id), {
        id,
        businessId: biz.id,
        businessName: sanitizeText(biz.name, BLUEPRINT_LIMITS.nameMax),
        ownerId: biz.ownerId || user.uid,
        clientEmail: normalizeEmail(biz.clientEmail),
        platform: payload.platform,
        storeName: cleanStoreName,
        storeUrl: cleanStoreUrl,
        adminEmail: cleanAdminEmail,
        status: payload.status,
        currency: cleanCurrency,
        monthlyOrdersTarget: cleanTarget,
        lastSyncAt: cleanLastSyncAt,
        lastSyncSummary: cleanLastSyncSummary,
        notes: cleanNotes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(`Connected ${cleanStoreName} for ${biz.name}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleDeleteEcommerceStore = async (store: EcommerceStore) => {
    if (!user) return;
    const path = `ecommerceStores/${store.id}`;
    try {
      await deleteDoc(doc(db, 'ecommerceStores', store.id));
      showToast(`Removed storefront "${store.storeName}"`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleSaveAccessChecklistItem = async (
    payload: AccessChecklistSavePayload
  ) => {
    if (!user) return;
    const biz = businesses.find((b) => b.id === payload.businessId);
    if (!biz) return;

    const cleanLabel =
      sanitizeText(payload.label, BLUEPRINT_LIMITS.accessLabelMax) ||
      payload.channel;
    const cleanMethod = sanitizeText(
      payload.accessMethod,
      BLUEPRINT_LIMITS.accessMethodMax
    );
    const cleanNotes = sanitizeText(
      payload.notes,
      BLUEPRINT_LIMITS.accessNotesMax
    );
    const cleanReceivedDate = sanitizeText(
      payload.receivedDate,
      BLUEPRINT_LIMITS.dateMax
    );

    if (payload.id) {
      const path = `accessChecklistItems/${payload.id}`;
      try {
        await updateDoc(doc(db, 'accessChecklistItems', payload.id), {
          channel: payload.channel,
          label: cleanLabel,
          status: payload.status,
          accessMethod: cleanMethod,
          notes: cleanNotes,
          receivedDate: cleanReceivedDate,
          clientEmail: normalizeEmail(biz.clientEmail),
          businessName: sanitizeText(biz.name, BLUEPRINT_LIMITS.nameMax),
          updatedAt: serverTimestamp(),
        });
        showToast(`${cleanLabel} access → ${payload.status}`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
      return;
    }

    const id = `acc_${crypto.randomUUID().replace(/-/g, '')}`;
    const path = `accessChecklistItems/${id}`;
    try {
      await setDoc(doc(db, 'accessChecklistItems', id), {
        id,
        businessId: biz.id,
        businessName: sanitizeText(biz.name, BLUEPRINT_LIMITS.nameMax),
        ownerId: biz.ownerId || user.uid,
        clientEmail: normalizeEmail(biz.clientEmail),
        channel: payload.channel,
        label: cleanLabel,
        status: payload.status,
        accessMethod: cleanMethod,
        notes: cleanNotes,
        receivedDate: cleanReceivedDate,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(`${cleanLabel} access → ${payload.status}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleDeleteAccessChecklistItem = async (
    item: AccessChecklistItem
  ) => {
    if (!user) return;
    const path = `accessChecklistItems/${item.id}`;
    try {
      await deleteDoc(doc(db, 'accessChecklistItems', item.id));
      showToast(`Removed "${item.label}" from access checklist`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleDeleteBusiness = async (biz: Business) => {
    if (!user) return;
    const path = `businesses/${biz.id}`;
    try {
      const childRefs: ReturnType<typeof doc>[] = [];
      const childDocs: Array<{
        collectionName: ClientChildCollectionName;
        docId: string;
        data: Record<string, unknown>;
      }> = [];
      for (const colName of CLIENT_CHILD_COLLECTIONS) {
        const snap = await getDocs(
          isSuperAdmin
            ? collection(db, colName)
            : query(collection(db, colName), where('ownerId', '==', user.uid))
        );
        for (const docSnap of snap.docs) {
          const docData = docSnap.data() as Record<string, unknown>;
          if (docData.businessId === biz.id) {
            childRefs.push(docSnap.ref);
            childDocs.push({
              collectionName: colName,
              docId: docSnap.id,
              data: docData,
            });
          }
        }
      }

      await createClientBackupSnapshot(biz, childDocs, 'manual_delete');
      await commitDeleteRefs(childRefs, `${path}/cascade`);
      await deleteDoc(doc(db, 'businesses', biz.id));

      if (selectedBusinessId === biz.id) {
        setSelectedBusinessId(null);
        setNavSection('overview');
      }
      if (previewBusinessId === biz.id) {
        setPreviewBusinessId(null);
        setWorkspaceMode('va');
      }
      showToast(`Deleted ${biz.name} (backup saved)`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleClearAllClients = async () => {
    if (!user) return;
    setClearingClients(true);
    try {
      const childRefs: ReturnType<typeof doc>[] = [];
      const docsByBiz = new Map<
        string,
        Array<{
          collectionName: ClientChildCollectionName;
          docId: string;
          data: Record<string, unknown>;
        }>
      >();

      for (const colName of CLIENT_CHILD_COLLECTIONS) {
        const snap = await getDocs(
          isSuperAdmin
            ? collection(db, colName)
            : query(collection(db, colName), where('ownerId', '==', user.uid))
        );
        for (const docSnap of snap.docs) {
          const docData = docSnap.data() as Record<string, unknown>;
          childRefs.push(docSnap.ref);
          const bizId = String(docData.businessId || '');
          if (bizId) {
            const list = docsByBiz.get(bizId) ?? [];
            list.push({
              collectionName: colName,
              docId: docSnap.id,
              data: docData,
            });
            docsByBiz.set(bizId, list);
          }
        }
      }

      const bizSnap = await getDocs(
        isSuperAdmin
          ? collection(db, 'businesses')
          : query(collection(db, 'businesses'), where('ownerId', '==', user.uid))
      );

      for (const bDoc of bizSnap.docs) {
        const bizData = bDoc.data() as Business;
        await createClientBackupSnapshot(
          bizData,
          docsByBiz.get(bizData.id) ?? [],
          'clear_all'
        );
      }

      await commitDeleteRefs(childRefs, 'businesses/clear_all_children');
      await commitDeleteRefs(
        bizSnap.docs.map((d) => d.ref),
        'businesses/clear_all'
      );

      setSelectedBusinessId(null);
      setPreviewBusinessId(null);
      setWorkspaceMode('va');
      setNavSection('overview');
      setClearClientsConfirmOpen(false);
      showToast('Cleared all client businesses (backups saved)');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'businesses');
    } finally {
      setClearingClients(false);
    }
  };

  const handleSaveTask = async (data: {
    businessId: string;
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    category: string;
    dueDate: string;
    estimatedHours: number;
    loggedHours: number;
    deliverableUrl: string;
    milestoneId: string;
  }) => {
    if (!user) return;
    const biz = businesses.find((b) => b.id === data.businessId);
    if (!biz) return;
    const ms = milestones.find((m) => m.id === data.milestoneId);

    if (editingTask) {
      const previousStatus = editingTask.status;
      const statusChanged = previousStatus !== data.status;
      const shouldNotify =
        statusChanged &&
        isNotifiableStatus(data.status) &&
        shouldTriggerAutomatedNotification(data.status, biz, automationSettings);

      const path = `tasks/${editingTask.id}`;
      try {
        await updateDoc(doc(db, 'tasks', editingTask.id), {
          title: sanitizeText(data.title, BLUEPRINT_LIMITS.titleMax),
          description: sanitizeText(data.description, BLUEPRINT_LIMITS.descriptionMax),
          status: data.status,
          lastNotifiedStatus: shouldNotify
            ? data.status
            : editingTask.lastNotifiedStatus ?? '',
          priority: data.priority,
          category: sanitizeText(data.category, BLUEPRINT_LIMITS.categoryMax),
          dueDate: sanitizeText(data.dueDate, BLUEPRINT_LIMITS.dateMax),
          estimatedHours: clampNumber(data.estimatedHours, 0, 1000),
          loggedHours: clampNumber(data.loggedHours, 0, 1000),
          deliverableUrl: sanitizeText(data.deliverableUrl, BLUEPRINT_LIMITS.urlMax),
          milestoneId: ms ? ms.id : '',
          milestoneTitle: ms ? sanitizeText(ms.title, BLUEPRINT_LIMITS.milestoneTitleMax) : '',
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }

      const updatedTaskObj: Task = {
        ...editingTask,
        title: sanitizeText(data.title, BLUEPRINT_LIMITS.titleMax),
        status: data.status,
        deliverableUrl: sanitizeText(data.deliverableUrl, BLUEPRINT_LIMITS.urlMax),
        milestoneId: ms ? ms.id : '',
      };

      await syncMilestoneOnTaskChange(updatedTaskObj, data.status);

      if (shouldNotify && isNotifiableStatus(data.status)) {
        const portalUrl = `${window.location.origin}/?portal=${biz.id}`;
        const result = await triggerTaskStatusNotification({
          task: updatedTaskObj,
          business: biz,
          previousStatus,
          newStatus: data.status,
          settings: automationSettings,
          portalUrl,
        });
        showToast(
          result.emailDispatched
            ? `Task saved & emailed ${biz.clientName}`
            : `Task saved & live portal update sent to ${biz.clientName}`
        );
      } else {
        showToast(`Saved task "${updatedTaskObj.title}"`);
      }
    } else {
      const id = `task_${crypto.randomUUID().replace(/-/g, '')}`;
      const path = `tasks/${id}`;
      const shouldNotify =
        isNotifiableStatus(data.status) &&
        shouldTriggerAutomatedNotification(data.status, biz, automationSettings);

      const newTaskPayload = {
        id,
        businessId: biz.id,
        businessName: sanitizeText(biz.name, BLUEPRINT_LIMITS.nameMax),
        ownerId: biz.ownerId || user.uid,
        clientEmail: normalizeEmail(biz.clientEmail),
        title: sanitizeText(data.title, BLUEPRINT_LIMITS.titleMax),
        description: sanitizeText(data.description, BLUEPRINT_LIMITS.descriptionMax),
        status: data.status,
        lastNotifiedStatus: shouldNotify ? data.status : '',
        priority: data.priority,
        category: sanitizeText(data.category, BLUEPRINT_LIMITS.categoryMax),
        dueDate: sanitizeText(data.dueDate, BLUEPRINT_LIMITS.dateMax),
        estimatedHours: clampNumber(data.estimatedHours, 0, 1000),
        loggedHours: clampNumber(data.loggedHours, 0, 1000),
        deliverableUrl: sanitizeText(data.deliverableUrl, BLUEPRINT_LIMITS.urlMax),
        milestoneId: ms ? ms.id : '',
        milestoneTitle: ms ? sanitizeText(ms.title, BLUEPRINT_LIMITS.milestoneTitleMax) : '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      try {
        await setDoc(doc(db, 'tasks', id), newTaskPayload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }

      if (convertingNeed) {
        try {
          await updateDoc(doc(db, 'needs', convertingNeed.id), {
            status: 'Converted to Task',
            linkedTaskId: id,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.UPDATE,
            `needs/${convertingNeed.id}`
          );
        }
        setConvertingNeed(null);
      }

      if (shouldNotify && isNotifiableStatus(data.status)) {
        const portalUrl = `${window.location.origin}/?portal=${biz.id}`;
        const result = await triggerTaskStatusNotification({
          task: {
            ...newTaskPayload,
            createdAt: undefined,
            updatedAt: undefined,
          } as Task,
          business: biz,
          previousStatus: 'New Task',
          newStatus: data.status,
          settings: automationSettings,
          portalUrl,
        });
        if (!result.emailDispatched && gmailServiceToken) {
          promptGmailForNotification(result.notification);
        }
        showToast(`Created task & notified ${biz.clientName}`);
      } else {
        showToast(`Created task "${newTaskPayload.title}"`);
      }
    }
  };

  const handleDeleteTask = async (task: Task) => {
    try {
      await deleteDoc(doc(db, 'tasks', task.id));
      showToast(`Deleted "${task.title}"`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `tasks/${task.id}`);
    }
  };

  const handleQuickCreateTask = async (data: QuickAddTaskFormData) => {
    if (!user) return;
    const biz = businesses.find((b) => b.id === data.businessId);
    if (!biz) return;

    const id = `task_${crypto.randomUUID().replace(/-/g, '')}`;
    const path = `tasks/${id}`;
    const shouldNotify =
      isNotifiableStatus(data.status) &&
      shouldTriggerAutomatedNotification(data.status, biz, automationSettings);

    const payload = {
      id,
      businessId: biz.id,
      businessName: sanitizeText(biz.name, BLUEPRINT_LIMITS.nameMax),
      ownerId: biz.ownerId || user.uid,
      clientEmail: normalizeEmail(biz.clientEmail),
      title: sanitizeText(data.title, BLUEPRINT_LIMITS.titleMax),
      description: sanitizeText(data.description, BLUEPRINT_LIMITS.descriptionMax),
      status: data.status,
      lastNotifiedStatus: shouldNotify ? data.status : '',
      priority: data.priority,
      category: 'General',
      dueDate: sanitizeText(data.dueDate, BLUEPRINT_LIMITS.dateMax),
      estimatedHours: 1,
      loggedHours: 0,
      deliverableUrl: '',
      milestoneId: '',
      milestoneTitle: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'tasks', id), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }

    if (shouldNotify && isNotifiableStatus(data.status)) {
      const portalUrl = `${window.location.origin}/?portal=${biz.id}`;
      const result = await triggerTaskStatusNotification({
        task: {
          ...payload,
          createdAt: undefined,
          updatedAt: undefined,
        } as Task,
        business: biz,
        previousStatus: 'New Task',
        newStatus: data.status,
        settings: automationSettings,
        portalUrl,
      });
      if (!result.emailDispatched && gmailServiceToken) {
        promptGmailForNotification(result.notification);
      }
    }

    showToast(`Added quick task to ${biz.name}`);
  };

  const handleBulkUpdateTaskStatus = async (
    targetTasks: Task[],
    nextStatus: TaskStatus
  ) => {
    if (!user) return;
    const ownedToUpdate = targetTasks.filter(
      (t) => (isSuperAdmin || t.ownerId === user.uid) && t.status !== nextStatus
    );
    if (ownedToUpdate.length === 0) return;

    try {
      for (let i = 0; i < ownedToUpdate.length; i += 450) {
        const batch = writeBatch(db);
        for (const task of ownedToUpdate.slice(i, i + 450)) {
          const biz = businesses.find((b) => b.id === task.businessId);
          const shouldNotify =
            Boolean(biz) &&
            isNotifiableStatus(nextStatus) &&
            shouldTriggerAutomatedNotification(nextStatus, biz!, automationSettings);
          batch.update(doc(db, 'tasks', task.id), {
            status: nextStatus,
            lastNotifiedStatus: shouldNotify
              ? nextStatus
              : task.lastNotifiedStatus ?? '',
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'tasks/bulk_status');
    }

    for (const task of ownedToUpdate) {
      await syncMilestoneOnTaskChange(task, nextStatus);
      const biz = businesses.find((b) => b.id === task.businessId);
      if (
        biz &&
        isNotifiableStatus(nextStatus) &&
        shouldTriggerAutomatedNotification(nextStatus, biz, automationSettings)
      ) {
        const portalUrl = `${window.location.origin}/?portal=${biz.id}`;
        await triggerTaskStatusNotification({
          task,
          business: biz,
          previousStatus: task.status,
          newStatus: nextStatus,
          settings: automationSettings,
          portalUrl,
        });
      }
    }

    showToast(
      `Updated ${ownedToUpdate.length} ${ownedToUpdate.length === 1 ? 'task' : 'tasks'} to ${formatTaskStatusLabel(nextStatus)}`
    );
  };

  const handleBulkDeleteTasks = async (targetTasks: Task[]) => {
    if (!user) return;
    const owned = targetTasks.filter((t) => isSuperAdmin || t.ownerId === user.uid);
    if (owned.length === 0) return;

    await commitDeleteRefs(
      owned.map((t) => doc(db, 'tasks', t.id)),
      'tasks/bulk_delete'
    );
    showToast(
      `Deleted ${owned.length} ${owned.length === 1 ? 'task' : 'tasks'}`
    );
  };

  const handleSaveMilestone = async (data: {
    businessId: string;
    title: string;
    description: string;
    startDate: string;
    targetDate: string;
    status: MilestoneStatus;
  }) => {
    if (!user) return;
    const biz = businesses.find((b) => b.id === data.businessId);
    if (!biz) return;

    if (editingMilestone) {
      try {
        await updateDoc(doc(db, 'milestones', editingMilestone.id), {
          title: sanitizeText(data.title, BLUEPRINT_LIMITS.milestoneTitleMax),
          description: sanitizeText(data.description, BLUEPRINT_LIMITS.milestoneDescMax),
          startDate: sanitizeText(data.startDate, BLUEPRINT_LIMITS.dateMax),
          targetDate: sanitizeText(data.targetDate, BLUEPRINT_LIMITS.dateMax),
          status: data.status,
          updatedAt: serverTimestamp(),
        });
        showToast('Milestone updated');
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `milestones/${editingMilestone.id}`
        );
      }
    } else {
      const id = `ms_${crypto.randomUUID().replace(/-/g, '')}`;
      try {
        await setDoc(doc(db, 'milestones', id), {
          id,
          businessId: biz.id,
          businessName: sanitizeText(biz.name, BLUEPRINT_LIMITS.nameMax),
          ownerId: biz.ownerId || user.uid,
          clientEmail: normalizeEmail(biz.clientEmail),
          title: sanitizeText(data.title, BLUEPRINT_LIMITS.milestoneTitleMax),
          description: sanitizeText(data.description, BLUEPRINT_LIMITS.milestoneDescMax),
          startDate: sanitizeText(data.startDate, BLUEPRINT_LIMITS.dateMax),
          targetDate: sanitizeText(data.targetDate, BLUEPRINT_LIMITS.dateMax),
          status: data.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast('Project milestone created');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `milestones/${id}`);
      }
    }
  };

  const handleDeleteMilestone = async (milestone: Milestone) => {
    try {
      await deleteDoc(doc(db, 'milestones', milestone.id));
      showToast(`Removed milestone "${milestone.title}"`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `milestones/${milestone.id}`);
    }
  };

  const handleSaveNeed = async (data: {
    businessId: string;
    title: string;
    details: string;
    needType: NeedType;
    urgency: NeedUrgency;
    resourceLink: string;
  }) => {
    if (!user) return;
    const biz = businesses.find((b) => b.id === data.businessId);
    if (!biz) return;

    const id = `need_${crypto.randomUUID().replace(/-/g, '')}`;
    try {
      await setDoc(doc(db, 'needs', id), {
        id,
        businessId: biz.id,
        businessName: sanitizeText(biz.name, BLUEPRINT_LIMITS.nameMax),
        ownerId: biz.ownerId,
        clientEmail: normalizeEmail(biz.clientEmail),
        title: sanitizeText(data.title, BLUEPRINT_LIMITS.titleMax),
        details: sanitizeText(data.details, BLUEPRINT_LIMITS.descriptionMax),
        needType: data.needType,
        urgency: data.urgency,
        status: 'Open',
        submittedBy: isSuperAdmin || biz.ownerId === user.uid ? 'va' : 'client',
        resourceLink: sanitizeText(data.resourceLink, BLUEPRINT_LIMITS.urlMax),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('Client need logged');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `needs/${id}`);
    }
  };

  const handleFulfillNeed = async (need: ClientNeed) => {
    try {
      await updateDoc(doc(db, 'needs', need.id), {
        status: 'Fulfilled',
        updatedAt: serverTimestamp(),
      });
      showToast(`Marked "${need.title}" as Fulfilled`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `needs/${need.id}`);
    }
  };

  const handleSubmitClientNeedFromPortal = async (payload: {
    business: Business;
    title: string;
    details: string;
    needType: NeedType;
    urgency: NeedUrgency;
    resourceLink: string;
  }) => {
    await handleSaveNeed({
      businessId: payload.business.id,
      title: payload.title,
      details: payload.details,
      needType: payload.needType,
      urgency: payload.urgency,
      resourceLink: payload.resourceLink,
    });
  };

  const handleClientFeedbackSubmit = async (
    task: Task,
    feedback: string,
    nextStatus: 'Completed' | 'In Progress' | 'Awaiting Feedback'
  ) => {
    try {
      await updateDoc(doc(db, 'tasks', task.id), {
        clientFeedback: sanitizeText(feedback, BLUEPRINT_LIMITS.feedbackMax),
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      await syncMilestoneOnTaskChange(task, nextStatus);
      showToast(
        nextStatus === 'Completed'
          ? `Approved and completed "${task.title}"`
          : `Feedback sent for "${task.title}"`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `tasks/${task.id}`);
    }
  };

  const handleMarkNotificationRead = async (notification: StatusNotification) => {
    try {
      await updateDoc(doc(db, 'notifications', notification.id), {
        clientRead: true,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.UPDATE,
        `notifications/${notification.id}`
      );
    }
  };

  const handleSaveAutomationSettings = async (
    data: Omit<AutomationRuleSettings, 'createdAt' | 'updatedAt'>
  ) => {
    if (!user) return;
    const ref = doc(db, 'automationSettings', user.uid);
    const cleanData = {
      ownerId: user.uid,
      senderName: sanitizeText(data.senderName, BLUEPRINT_LIMITS.nameMax),
      notifyOnInProgress: data.notifyOnInProgress,
      notifyOnAwaitingFeedback: data.notifyOnAwaitingFeedback,
      notifyOnCompleted: data.notifyOnCompleted,
      inProgressSubject: sanitizeText(
        data.inProgressSubject,
        BLUEPRINT_LIMITS.templateSubjectMax
      ),
      inProgressBody: sanitizeText(
        data.inProgressBody,
        BLUEPRINT_LIMITS.templateBodyMax
      ),
      awaitingFeedbackSubject: sanitizeText(
        data.awaitingFeedbackSubject,
        BLUEPRINT_LIMITS.templateSubjectMax
      ),
      awaitingFeedbackBody: sanitizeText(
        data.awaitingFeedbackBody,
        BLUEPRINT_LIMITS.templateBodyMax
      ),
      completedSubject: sanitizeText(
        data.completedSubject,
        BLUEPRINT_LIMITS.templateSubjectMax
      ),
      completedBody: sanitizeText(
        data.completedBody,
        BLUEPRINT_LIMITS.templateBodyMax
      ),
    };

    try {
      if (automationSettings) {
        await updateDoc(ref, {
          ...cleanData,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ...cleanData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.WRITE,
        `automationSettings/${user.uid}`
      );
    }
  };

  const handleSeedDefaultServices = async () => {
    if (!user) return;
    await syncDefaultServicePackages(user.uid, ownerServices);
    showToast('Synced Basic, Standard, and Premium service packages');
  };

  const handleSaveService = async (
    data: {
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
    },
    editing?: ServicePackage | null
  ) => {
    if (!user) return;
    const payload = {
      name: sanitizeText(data.name, BLUEPRINT_LIMITS.nameMax),
      tier: data.tier,
      description: sanitizeText(data.description, BLUEPRINT_LIMITS.serviceDescMax),
      features: sanitizeText(data.features, BLUEPRINT_LIMITS.serviceDescMax),
      priceUsd: clampNumber(data.priceUsd, 0, 100000),
      priceKes: clampNumber(data.priceKes, 0, 15000000),
      billingCycle: data.billingCycle,
      includedHoursMonthly: clampNumber(data.includedHoursMonthly, 0, 1000),
      isActive: data.isActive,
      isPopular: Boolean(data.isPopular ?? data.tier === 'Standard'),
    };

    if (editing) {
      try {
        await updateDoc(doc(db, 'services', editing.id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
        showToast(`Updated ${payload.name} package`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `services/${editing.id}`);
      }
    } else {
      const id = `svc_${crypto.randomUUID().replace(/-/g, '')}`;
      try {
        await setDoc(doc(db, 'services', id), {
          id,
          ownerId: user.uid,
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(`Created ${payload.name} package`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `services/${id}`);
      }
    }
  };

  const handleArchiveService = async (svc: ServicePackage) => {
    try {
      await updateDoc(doc(db, 'services', svc.id), {
        isActive: false,
        updatedAt: serverTimestamp(),
      });
      showToast(`Archived ${svc.name} (${svc.tier}) package`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `services/${svc.id}`);
    }
  };

  const handleDeleteService = async (svc: ServicePackage) => {
    try {
      await deleteDoc(doc(db, 'services', svc.id));
      showToast(`Deleted ${svc.name} package`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `services/${svc.id}`);
    }
  };

  const handleCreateAppointment = async (data: {
    businessId: string;
    title: string;
    meetingType: MeetingType;
    scheduledDate: string;
    scheduledTime: string;
    durationMinutes: number;
    details: string;
    meetingLink: string;
    createGoogleMeet?: boolean;
    status: AppointmentStatus;
  }) => {
    if (!user) return;
    const biz = businesses.find((b) => b.id === data.businessId);
    if (!biz) return;
    const id = `appt_${crypto.randomUUID().replace(/-/g, '')}`;
    const isOwner = isSuperAdmin || biz.ownerId === user.uid;

    let finalMeetingLink = data.meetingLink;
    let meetCreated = false;

    if (isOwner && data.createGoogleMeet) {
      let token = calendarServiceToken;
      if (!token) {
        token = await handleConnectGoogleWorkspace('calendar');
      }
      if (!token) {
        const msg =
          'Connect Google Calendar to generate a Google Meet link, or uncheck to enter a Zoom/custom link.';
        showToast(msg);
        throw new Error(msg);
      }

      try {
        const createdEvent = await createGoogleCalendarEvent(token, {
          summary: `${data.title} (${biz.name})`,
          date: data.scheduledDate,
          time: data.scheduledTime,
          durationMinutes: data.durationMinutes,
          description: data.details,
          attendeeEmail: biz.clientEmail,
          createMeetLink: true,
        });
        if (!createdEvent.hangoutLink) {
          throw new Error(
            'Google Calendar created the event, but did not return a Google Meet link.'
          );
        }
        finalMeetingLink = createdEvent.hangoutLink;
        meetCreated = true;
        setCalendarRefreshKey((k) => k + 1);
      } catch (err) {
        if (err instanceof GoogleCalendarAuthExpiredError) {
          clearCachedAccessToken('calendar');
          const remaining = getGrantedWorkspaceServices();
          setGrantedServices(remaining);
          if (remaining.length === 0) setGmailToken(null);
          setGoogleTokenExpired(true);
        }
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to create Google Calendar event & Meet link.';
        showToast(message);
        throw err instanceof Error ? err : new Error(message);
      }
    }

    try {
      await setDoc(doc(db, 'appointments', id), {
        id,
        businessId: biz.id,
        businessName: sanitizeText(biz.name, BLUEPRINT_LIMITS.nameMax),
        ownerId: biz.ownerId,
        clientName: sanitizeText(biz.clientName, BLUEPRINT_LIMITS.nameMax),
        clientEmail: normalizeEmail(biz.clientEmail),
        title: sanitizeText(data.title, BLUEPRINT_LIMITS.appointmentTitleMax),
        meetingType: data.meetingType,
        scheduledDate: sanitizeText(data.scheduledDate, BLUEPRINT_LIMITS.dateMax),
        scheduledTime: sanitizeText(data.scheduledTime, BLUEPRINT_LIMITS.timeMax),
        durationMinutes: clampNumber(data.durationMinutes, 15, 240),
        details: sanitizeText(data.details, BLUEPRINT_LIMITS.milestoneDescMax),
        meetingLink: sanitizeText(finalMeetingLink, BLUEPRINT_LIMITS.urlMax),
        status: isOwner ? data.status : 'Requested',
        requestedBy: isOwner ? 'va' : 'client',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(
        meetCreated
          ? 'Appointment scheduled with Google Meet link'
          : isOwner
            ? 'Appointment scheduled'
            : 'Appointment request sent to assistant'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `appointments/${id}`);
    }
  };

  const handleUpdateAppointment = async (
    appt: Appointment,
    updates: {
      status?: AppointmentStatus;
      meetingLink?: string;
      scheduledDate?: string;
      scheduledTime?: string;
    }
  ) => {
    try {
      await updateDoc(doc(db, 'appointments', appt.id), {
        ...(updates.status ? { status: updates.status } : {}),
        ...(updates.meetingLink !== undefined
          ? { meetingLink: sanitizeText(updates.meetingLink, BLUEPRINT_LIMITS.urlMax) }
          : {}),
        ...(updates.scheduledDate
          ? { scheduledDate: sanitizeText(updates.scheduledDate, BLUEPRINT_LIMITS.dateMax) }
          : {}),
        ...(updates.scheduledTime
          ? { scheduledTime: sanitizeText(updates.scheduledTime, BLUEPRINT_LIMITS.timeMax) }
          : {}),
        updatedAt: serverTimestamp(),
      });
      showToast(`Updated appointment "${appt.title}"`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `appointments/${appt.id}`);
    }
  };

  const handleDeleteAppointment = async (appt: Appointment) => {
    try {
      await deleteDoc(doc(db, 'appointments', appt.id));
      showToast(`Removed appointment "${appt.title}"`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `appointments/${appt.id}`);
    }
  };

  const handleCreatePayment = async (data: {
    businessId: string;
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
    status: PaymentStatus;
    paidDate: string;
  }) => {
    if (!user) return;
    const biz = businesses.find((b) => b.id === data.businessId);
    if (!biz) return;
    const id = `pay_${crypto.randomUUID().replace(/-/g, '')}`;
    const isOwner = isSuperAdmin || biz.ownerId === user.uid;

    try {
      await setDoc(doc(db, 'payments', id), {
        id,
        businessId: biz.id,
        businessName: sanitizeText(biz.name, BLUEPRINT_LIMITS.nameMax),
        ownerId: biz.ownerId,
        clientName: sanitizeText(biz.clientName, BLUEPRINT_LIMITS.nameMax),
        clientEmail: normalizeEmail(biz.clientEmail),
        serviceId: sanitizeText(data.serviceId ?? '', BLUEPRINT_LIMITS.idMax),
        serviceName: sanitizeText(data.serviceName, BLUEPRINT_LIMITS.nameMax),
        amount: clampNumber(data.amount, 1, 10000000),
        currency: data.currency,
        billingCycle: data.billingCycle,
        billingPeriod: sanitizeText(data.billingPeriod, BLUEPRINT_LIMITS.billingPeriodMax),
        paymentMethod: data.paymentMethod,
        mpesaPhone: sanitizeText(data.mpesaPhone, BLUEPRINT_LIMITS.mpesaPhoneMax),
        referenceCode: sanitizeText(data.referenceCode, BLUEPRINT_LIMITS.referenceCodeMax),
        notes: sanitizeText(data.notes, BLUEPRINT_LIMITS.paymentNotesMax),
        status: isOwner ? data.status : 'Pending',
        paidDate: sanitizeText(data.paidDate, BLUEPRINT_LIMITS.dateMax),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(
        isOwner
          ? `Recorded ${formatCurrencyAmount(data.amount, data.currency)} payment`
          : `Payment submitted (${data.paymentMethod} · ${data.referenceCode})`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `payments/${id}`);
    }
  };

  const handleUpdatePaymentStatus = async (
    payment: PaymentRecord,
    nextStatus: PaymentStatus
  ) => {
    try {
      await updateDoc(doc(db, 'payments', payment.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      showToast(`Payment ${payment.referenceCode} marked ${nextStatus}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `payments/${payment.id}`);
    }
  };

  const handleSubmitClientTaskFromPortal = async (payload: {
    business: Business;
    title: string;
    description: string;
    priority: TaskPriority;
    category: string;
    dueDate: string;
    estimatedHours: number;
  }) => {
    if (!user) return;
    const id = `task_${crypto.randomUUID().replace(/-/g, '')}`;
    try {
      await setDoc(doc(db, 'tasks', id), {
        id,
        businessId: payload.business.id,
        businessName: sanitizeText(payload.business.name, BLUEPRINT_LIMITS.nameMax),
        ownerId: payload.business.ownerId,
        clientEmail: normalizeEmail(payload.business.clientEmail),
        title: sanitizeText(payload.title, BLUEPRINT_LIMITS.titleMax),
        description: sanitizeText(payload.description, BLUEPRINT_LIMITS.descriptionMax),
        status: 'To Do',
        priority: payload.priority,
        category: sanitizeText(payload.category, BLUEPRINT_LIMITS.categoryMax),
        dueDate: sanitizeText(payload.dueDate, BLUEPRINT_LIMITS.dateMax),
        estimatedHours: clampNumber(payload.estimatedHours, 0, 1000),
        loggedHours: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(`Submitted task "${payload.title}" to assistant`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `tasks/${id}`);
    }
  };

  const handleSelectServicePackageFromPortal = async (
    biz: Business,
    svc: ServicePackage
  ) => {
    try {
      await updateDoc(doc(db, 'businesses', biz.id), {
        selectedServiceId: svc.id,
        selectedServiceName: sanitizeText(svc.name, BLUEPRINT_LIMITS.nameMax),
        billingCycle: svc.billingCycle,
        retainerHoursMonthly: clampNumber(svc.includedHoursMonthly, 0, 10000),
        updatedAt: serverTimestamp(),
      });
      showToast(`Switched plan to ${svc.name}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `businesses/${biz.id}`);
    }
  };

  const handleClientSelfRegister = async (data: {
    businessName: string;
    clientName: string;
    industry: string;
    selectedServiceId: string;
    billingCurrency?: CurrencyCode;
    summaryNotes: string;
  }) => {
    if (!user || !user.email) return;

    const chosenService =
      registrationServices.find((s) => s.id === data.selectedServiceId) ??
      adminOwnedServices.find((s) => s.isActive && s.id === data.selectedServiceId) ??
      adminOwnedServices.find((s) => s.isActive && s.tier === data.selectedServiceId) ??
      registrationServices[0];

    if (!chosenService) {
      const msg =
        'Admin service packages have not been published yet. Please ask the Deskline admin to sync packages before registering.';
      showToast(msg);
      throw new Error(msg);
    }

    const bizId = `biz_${crypto.randomUUID().replace(/-/g, '')}`;
    try {
      await setDoc(doc(db, 'businesses', bizId), {
        id: bizId,
        ownerId: chosenService.ownerId,
        name: sanitizeText(data.businessName, BLUEPRINT_LIMITS.nameMax),
        industry: sanitizeText(data.industry, BLUEPRINT_LIMITS.industryMax),
        clientName: sanitizeText(data.clientName, BLUEPRINT_LIMITS.nameMax),
        clientEmail: normalizeEmail(user.email),
        retainerHoursMonthly: clampNumber(chosenService.includedHoursMonthly, 0, 10000),
        hoursLoggedMonthly: 0,
        status: 'Onboarding',
        summaryNotes: sanitizeText(data.summaryNotes, BLUEPRINT_LIMITS.notesMax),
        autoNotifyOnProgress: true,
        autoNotifyOnFeedback: true,
        autoNotifyOnCompleted: true,
        selectedServiceId: chosenService.id,
        selectedServiceName: sanitizeText(chosenService.name, BLUEPRINT_LIMITS.nameMax),
        billingCycle: chosenService.billingCycle,
        billingCurrency: data.billingCurrency ?? 'KES',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setPreviewBusinessId(bizId);
      setWorkspaceMode('client_portal');
      showToast(`Registered ${data.businessName} on ${chosenService.name} plan`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `businesses/${bizId}`);
    }
  };

  const handleSendMessage = async (payload: {
    businessId: string;
    body: string;
    messageType: MessageType;
    attachmentUrl: string;
    attachmentLabel: string;
    taskId: string;
  }) => {
    if (!user || !user.email) return;
    const biz = businesses.find((b) => b.id === payload.businessId);
    if (!biz) return;
    const isOwner = isSuperAdmin || biz.ownerId === user.uid;
    const linkedTask = payload.taskId
      ? tasks.find((t) => t.id === payload.taskId && t.businessId === biz.id)
      : undefined;
    const id = `msg_${crypto.randomUUID().replace(/-/g, '')}`;

    try {
      await setDoc(doc(db, 'messages', id), {
        id,
        businessId: biz.id,
        businessName: sanitizeText(biz.name, BLUEPRINT_LIMITS.nameMax),
        ownerId: biz.ownerId,
        clientEmail: normalizeEmail(biz.clientEmail),
        senderRole: isOwner ? 'va' : 'client',
        senderName: sanitizeText(
          isOwner
            ? user.displayName || 'Deskline Assistant'
            : biz.clientName || user.displayName || 'Client',
          BLUEPRINT_LIMITS.nameMax
        ),
        senderEmail: normalizeEmail(user.email),
        messageType: isOwner ? payload.messageType : 'message',
        body: sanitizeText(payload.body, BLUEPRINT_LIMITS.messageBodyMax),
        attachmentUrl: sanitizeText(payload.attachmentUrl, BLUEPRINT_LIMITS.urlMax),
        attachmentLabel: sanitizeText(
          payload.attachmentLabel,
          BLUEPRINT_LIMITS.attachmentLabelMax
        ),
        taskId: linkedTask ? linkedTask.id : '',
        taskTitle: linkedTask
          ? sanitizeText(linkedTask.title, BLUEPRINT_LIMITS.titleMax)
          : '',
        readByRecipient: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(
        isOwner && payload.messageType === 'deliverable'
          ? `Deliverable shared with ${biz.clientName}`
          : 'Message sent'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `messages/${id}`);
    }
  };

  const handleMarkMessageRead = async (msg: ClientMessage) => {
    if (msg.readByRecipient) return;
    try {
      await updateDoc(doc(db, 'messages', msg.id), {
        readByRecipient: true,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `messages/${msg.id}`);
    }
  };

  const handleDeliverTaskWork = async (payload: {
    task: Task;
    nextStatus: 'Awaiting Feedback' | 'Completed';
    deliverableUrl: string;
    attachmentLabel: string;
    deliveryNote: string;
    sendViaGmail: boolean;
  }) => {
    if (!user || !user.email) return;
    const { task, nextStatus } = payload;
    const biz = businesses.find((b) => b.id === task.businessId);
    if (!biz || (!isSuperAdmin && task.ownerId !== user.uid)) return;

    const cleanUrl = sanitizeText(payload.deliverableUrl, BLUEPRINT_LIMITS.urlMax);
    const cleanLabel = sanitizeText(
      payload.attachmentLabel,
      BLUEPRINT_LIMITS.attachmentLabelMax
    );
    const previousStatus = task.status;
    const shouldNotify = shouldTriggerAutomatedNotification(
      nextStatus,
      biz,
      automationSettings
    );

    try {
      await updateDoc(doc(db, 'tasks', task.id), {
        status: nextStatus,
        deliverableUrl: cleanUrl,
        lastNotifiedStatus: shouldNotify ? nextStatus : task.lastNotifiedStatus ?? '',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `tasks/${task.id}`);
    }

    const updatedTaskObj: Task = {
      ...task,
      status: nextStatus,
      deliverableUrl: cleanUrl,
    };

    await syncMilestoneOnTaskChange(updatedTaskObj, nextStatus);

    const msgId = `msg_${crypto.randomUUID().replace(/-/g, '')}`;
    try {
      await setDoc(doc(db, 'messages', msgId), {
        id: msgId,
        businessId: biz.id,
        businessName: sanitizeText(biz.name, BLUEPRINT_LIMITS.nameMax),
        ownerId: biz.ownerId,
        clientEmail: normalizeEmail(biz.clientEmail),
        senderRole: 'va',
        senderName: sanitizeText(
          user.displayName || 'Deskline Assistant',
          BLUEPRINT_LIMITS.nameMax
        ),
        senderEmail: normalizeEmail(user.email),
        messageType: 'deliverable',
        body: sanitizeText(payload.deliveryNote, BLUEPRINT_LIMITS.messageBodyMax),
        attachmentUrl: cleanUrl,
        attachmentLabel:
          cleanLabel || sanitizeText(task.title, BLUEPRINT_LIMITS.attachmentLabelMax),
        taskId: task.id,
        taskTitle: sanitizeText(task.title, BLUEPRINT_LIMITS.titleMax),
        readByRecipient: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `messages/${msgId}`);
    }

    const portalUrl = `${window.location.origin}/?portal=${biz.id}`;
    let createdNotifId: string | null = null;
    if (shouldNotify) {
      const result = await triggerTaskStatusNotification({
        task: updatedTaskObj,
        business: biz,
        previousStatus,
        newStatus: nextStatus,
        settings: automationSettings,
        portalUrl,
      });
      createdNotifId = result.notification.id;
    }

    if (payload.sendViaGmail) {
      setPendingGmailNotificationId(createdNotifId);
      setPendingGmailAction({
        actionType: 'send_email',
        to: biz.clientEmail,
        subject: `[Deliverable] ${task.title} — ${nextStatus}`,
        body: `${payload.deliveryNote}${cleanUrl ? `\n\nDeliverable link: ${cleanUrl}` : ''}\n\nClient portal: ${portalUrl}`,
        contextLabel: `Send deliverable handover for "${task.title}" to ${biz.clientName} via Gmail.`,
      });
    }

    showToast(`Delivered "${task.title}" to ${biz.clientName}'s portal`);
  };

  const copyPortalLink = async (biz: Business) => {
    const url = `${window.location.origin}/?portal=${biz.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(biz.id);
      showToast(`Copied shared portal link for ${biz.name}`);
      window.setTimeout(() => setCopiedId(null), 2500);
    } catch {
      showToast(`Portal URL: ${url}`);
    }
  };

  const copyInviteLink = async () => {
    if (!user) return;
    const url = `${window.location.origin}/?invite=${user.uid}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId('invite_link');
      showToast('Copied client signup invite link');
      window.setTimeout(() => setCopiedId(null), 2500);
    } catch {
      showToast(`Signup Invite URL: ${url}`);
    }
  };

  // Offline Fallback Screen (never serve stale or cached user data offline)
  if (!isOnline) {
    return <OfflineFallbackView theme={theme} onToggleTheme={toggleTheme} />;
  }

  // Auth loading state
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F4F6F9] dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="text-sm text-slate-600 dark:text-slate-400">
          Connecting to Deskline workspace...
        </div>
      </div>
    );
  }

  // Public Landing, Legal Pages, & Sign-In Gate
  if (!user) {
    if (publicPage === 'landing') {
      return (
        <Suspense fallback={<LoadingFallback variant="page" label="Loading Deskline..." />}>
          <PublicLandingView
            theme={theme}
            onToggleTheme={toggleTheme}
            services={adminOwnedServices}
            onOpenSignIn={() => {
              setAuthMode('signin');
              setAuthError(null);
              setAuthNotice(null);
              navigatePublicPage('signin');
            }}
            onOpenLegal={(page) => navigatePublicPage(page)}
          />
        </Suspense>
      );
    }

    if (publicPage === 'privacy' || publicPage === 'terms') {
      return (
        <Suspense fallback={<LoadingFallback variant="page" label="Loading page..." />}>
          <PublicLegalView
            page={publicPage}
            theme={theme}
            onToggleTheme={toggleTheme}
            onBackHome={() => navigatePublicPage('landing')}
            onSwitchPage={(next) => navigatePublicPage(next)}
            onOpenSignIn={() => {
              setAuthMode('signin');
              setAuthError(null);
              setAuthNotice(null);
              navigatePublicPage('signin');
            }}
          />
        </Suspense>
      );
    }

    return (
      <div className="min-h-screen bg-[#F4F6F9] dark:bg-slate-950 flex flex-col justify-between overflow-x-hidden">
        <header className="bg-[#0F213B] border-b border-[#1A3152] text-white">
          <div className="max-w-6xl mx-auto px-3 sm:px-6 py-3 flex items-center justify-between gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => navigatePublicPage('landing')}
              className="text-base sm:text-lg font-bold tracking-tight text-white hover:text-blue-200 transition-colors whitespace-nowrap shrink-0 font-display"
            >
              Deskline
            </button>
            <div className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-300">
              <span className="whitespace-nowrap">Multi-Business Console</span>
              <span className="whitespace-nowrap">Shared Client Portals</span>
              <span className="whitespace-nowrap">Appointments &amp; Packages</span>
              <span className="whitespace-nowrap">M-Pesa &amp; Card Billing</span>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => navigatePublicPage('landing')}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:text-white rounded hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                Home
              </button>
              <ThemeToggleButton
                theme={theme}
                onToggle={toggleTheme}
                tone="navy"
                compact
              />
              <GoogleSignInButton
                onClick={handleGoogleSignIn}
                disabled={signingIn}
                label={signingIn ? 'Signing in...' : 'Google Sign in'}
              />
            </div>
          </div>
        </header>

        <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start lg:items-center">
          <div className="lg:col-span-6 space-y-5">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-tight text-balance">
              One operations workspace for every client business you run.
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Manage tasks, retainer hours, recurring client needs, consultations, service packages, M-Pesa &amp; card payments, WooCommerce &amp; Shopify stores, and client portals in real time.
            </p>
            <div className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300 pt-1">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                <span>
                  Basic Google sign-in only requests your profile &amp; email; Workspace scopes connect on demand for the VA owner
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                <span>
                  Clients can sign in with Google or verified email &amp; password to view only their own portal
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                <span>
                  Track deliverables, live task timers, M-Pesa/card billing, and e-commerce storefronts
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar
                  src="/src/assets/images/avatar_va_lead_1795875778467.jpg"
                  name="Deskline VA"
                  size="lg"
                />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {authMode === 'signup'
                      ? 'Create Client Account'
                      : authMode === 'reset'
                        ? 'Reset Password'
                        : 'Sign in to Deskline'}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Role-isolated &amp; email-verified workspace
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(
                [
                  { id: 'signin', label: 'Sign In' },
                  { id: 'signup', label: 'Sign Up' },
                  { id: 'reset', label: 'Reset' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setAuthMode(tab.id);
                    setAuthError(null);
                    setAuthNotice(null);
                  }}
                  className={`px-2 py-2 text-xs font-semibold rounded-md transition-colors ${
                    authMode === tab.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleEmailPasswordSubmit} className="space-y-3.5">
              {authMode === 'signup' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={authDisplayName}
                    onChange={(e) => setAuthDisplayName(e.target.value)}
                    placeholder="e.g. Grace Wanjiku"
                    className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="you@business.com"
                  className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              {authMode !== 'reset' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    autoComplete={
                      authMode === 'signup' ? 'new-password' : 'current-password'
                    }
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              )}

              {authError && (
                <p className="text-xs sm:text-sm text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 rounded-md px-3 py-2.5">
                  {authError}
                </p>
              )}

              {authNotice && (
                <p className="text-xs sm:text-sm text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-md px-3 py-2.5">
                  {authNotice}
                </p>
              )}

              <button
                type="submit"
                disabled={signingIn}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors disabled:opacity-50"
              >
                <KeyRound className="w-4 h-4 shrink-0" />
                {signingIn
                  ? 'Please wait...'
                  : authMode === 'signup'
                    ? 'Create Account & Send Verification'
                    : authMode === 'reset'
                      ? 'Send Password Reset Email'
                      : 'Sign in with Email'}
              </button>
            </form>

            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200 dark:border-slate-800" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-2 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400">
                  Or continue with Google (profile &amp; email only)
                </span>
              </div>
            </div>

            <div className="flex justify-center">
              <GoogleSignInButton
                onClick={handleGoogleSignIn}
                disabled={signingIn}
                label={signingIn ? 'Connecting Account...' : 'Sign in with Google'}
              />
            </div>
          </div>
        </main>

        <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-500 dark:text-slate-400 gap-2 sm:gap-4">
            <span>Deskline Operations Workspace</span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => navigatePublicPage('privacy')}
                className="hover:text-slate-900 dark:hover:text-slate-100"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => navigatePublicPage('terms')}
                className="hover:text-slate-900 dark:hover:text-slate-100"
              >
                Terms
              </button>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  // Email Verification Gate (Required by Firestore security rules before reading/writing client data)
  if (!user.emailVerified && !emailVerifiedState) {
    return (
      <div className="min-h-screen bg-[#F4F6F9] dark:bg-slate-950 flex flex-col overflow-x-hidden">
        <header className="bg-[#0F213B] border-b border-[#1A3152] text-white">
          <div className="max-w-4xl mx-auto px-3 sm:px-6 py-3 flex items-center justify-between gap-2">
            <span className="text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
              Deskline
            </span>
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <ThemeToggleButton
                theme={theme}
                onToggle={toggleTheme}
                tone="navy"
                compact
              />
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-slate-100 bg-white/10 border border-white/15 hover:bg-white/20 rounded-md whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-lg w-full mx-auto px-4 sm:px-6 py-12 my-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-6 sm:p-8 space-y-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <MailCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  Verify your email address
                </h1>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  To protect client data, Firestore access requires a verified email matching your client record. We sent a verification link to{' '}
                  <span className="font-semibold text-slate-900 dark:text-slate-100 break-all">
                    {user.email}
                  </span>
                  .
                </p>
              </div>
            </div>

            {authError && (
              <p className="text-xs sm:text-sm text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 rounded-md px-3 py-2.5">
                {authError}
              </p>
            )}

            {authNotice && (
              <p className="text-xs sm:text-sm text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-md px-3 py-2.5">
                {authNotice}
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                disabled={verificationBusy}
                onClick={handleCheckEmailVerified}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {verificationBusy ? 'Checking...' : 'I Verified My Email'}
              </button>
              <button
                type="button"
                disabled={verificationBusy}
                onClick={handleResendVerification}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors disabled:opacity-50"
              >
                <RefreshCw className="w-4 h-4 shrink-0" />
                Resend Verification Email
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Strict Access Restriction Gate when ?portal=<businessId> does not match signed-in account
  if (isPortalAccessRestricted) {
    return (
      <div className="min-h-screen bg-[#F4F6F9] dark:bg-slate-950 flex flex-col justify-between p-4 sm:p-6">
        <div className="max-w-lg w-full mx-auto my-auto bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Private Client Portal Access Restricted
              </h1>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                This portal link belongs to a specific client email address. You are currently signed in as{' '}
                <span className="font-semibold text-slate-900 dark:text-slate-100 break-all">
                  {user.email}
                </span>
                , which does not have access to this business portal.
              </p>
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Switch Google Account
            </button>
            {clientBusinesses.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setPortalParam(null);
                  window.history.replaceState({}, '', window.location.pathname);
                  setPreviewBusinessId(clientBusinesses[0].id);
                  setWorkspaceMode('client_portal');
                }}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md"
              >
                Open Your Assigned Portal
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setPortalParam(null);
                window.history.replaceState({}, '', window.location.pathname);
                setClientRegModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Register Your Business
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Invited Client Onboarding Screen (?invite=<vaOwnerId>) before business creation
  if (
    inviteOwnerId &&
    !dataLoading &&
    ownerBusinesses.length === 0 &&
    clientBusinesses.length === 0
  ) {
    return (
      <div className="min-h-screen bg-[#F4F6F9] dark:bg-slate-950 flex flex-col overflow-x-hidden">
        <header className="bg-[#0F213B] border-b border-[#1A3152] text-white">
          <div className="max-w-5xl mx-auto px-3 sm:px-6 py-3 flex items-center justify-between gap-2 sm:gap-3">
            <span className="text-base sm:text-lg font-bold tracking-tight text-white truncate">
              Deskline Onboarding
            </span>
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <span className="hidden sm:inline text-xs text-slate-300">
                {user.email}
              </span>
              <ThemeToggleButton
                theme={theme}
                onToggle={toggleTheme}
                tone="navy"
                compact
              />
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-100 bg-white/10 border border-white/15 hover:bg-white/20 rounded-md whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-16 w-full">
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-6 sm:p-8 text-center space-y-4">
            <UserPlus className="w-9 h-9 text-blue-600 dark:text-blue-400 mx-auto" />
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Register Your Business &amp; Service Plan
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Signed in as <span className="font-semibold break-all">{user.email}</span>. Choose your service package to launch your private real-time client portal for tasks, appointments, messages, and deliverables.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setClientRegModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                Complete Client Registration
              </button>
            </div>
          </div>
        </main>

        {clientRegModalOpen && (
          <ClientRegistrationModal
            defaultClientName={user.displayName || ''}
            clientEmail={user.email || ''}
            services={registrationServices}
            onClose={() => setClientRegModalOpen(false)}
            onRegister={async (regData) => {
              await handleClientSelfRegister(regData);
              setInviteOwnerId(null);
              window.history.replaceState({}, '', window.location.pathname);
            }}
          />
        )}
        {toastMessage && (
          <div className="fixed bottom-5 right-5 z-50 bg-slate-900 dark:bg-slate-800 border border-slate-800 dark:border-slate-700 text-white text-xs font-medium px-4 py-3 rounded-md shadow-lg max-w-sm">
            {toastMessage}
          </div>
        )}
      </div>
    );
  }

  // Private Client Portal Mode (either client signed in or VA previewing)
  if (workspaceMode === 'client_portal' && portalBusiness) {
    const isPreviewMode = isSuperAdmin || portalBusiness.ownerId === user.uid;
    return (
      <>
        <Suspense fallback={<LoadingFallback variant="page" label="Loading client portal..." />}>
          <ClientPortalView
            business={portalBusiness}
            accessibleBusinesses={isPreviewMode ? [] : clientBusinesses}
            signedInEmail={user.email ?? ''}
            onSwitchBusiness={(biz) => setPreviewBusinessId(biz.id)}
            onSignOut={isPreviewMode ? undefined : handleSignOut}
            tasks={tasks}
            milestones={milestones}
            needs={needs}
            notifications={notifications}
            messages={messages}
            services={adminOwnedServices}
            appointments={appointments}
            payments={payments}
            socialAccounts={socialAccounts}
            accessChecklistItems={accessChecklistItems}
            vaWorkItems={vaWorkItems}
            theme={theme}
            onToggleTheme={toggleTheme}
            isPreviewMode={isPreviewMode}
            onExitPreview={
              isPreviewMode
                ? () => {
                    setWorkspaceMode('va');
                    setPreviewBusinessId(null);
                    setPortalParam(null);
                    window.history.replaceState({}, '', window.location.pathname);
                  }
                : undefined
            }
            onSendMessage={handleSendMessage}
            onMarkMessageRead={handleMarkMessageRead}
            onSubmitClientTask={handleSubmitClientTaskFromPortal}
            onSubmitClientNeed={handleSubmitClientNeedFromPortal}
            onSubmitTaskFeedback={handleClientFeedbackSubmit}
            onMarkNotificationRead={handleMarkNotificationRead}
            onInspectNotification={(notif) => setPreviewNotification(notif)}
            onSelectServicePackage={handleSelectServicePackageFromPortal}
            onBookAppointment={(payload) =>
              handleCreateAppointment({
                businessId: payload.business.id,
                title: payload.title,
                meetingType: payload.meetingType,
                scheduledDate: payload.scheduledDate,
                scheduledTime: payload.scheduledTime,
                durationMinutes: payload.durationMinutes,
                details: payload.details,
                meetingLink: '',
                status: 'Requested',
              })
            }
            onCancelAppointment={(appt) =>
              handleUpdateAppointment(appt, { status: 'Cancelled' })
            }
            onSubmitPayment={(payload) =>
              handleCreatePayment({
                businessId: payload.business.id,
                serviceId: payload.serviceId,
                serviceName: payload.serviceName,
                amount: payload.amount,
                currency: payload.currency,
                billingCycle: payload.billingCycle,
                billingPeriod: payload.billingPeriod,
                paymentMethod: payload.paymentMethod,
                mpesaPhone: payload.mpesaPhone,
                referenceCode: payload.referenceCode,
                notes: payload.notes,
                status: 'Pending',
                paidDate: new Date().toISOString().slice(0, 10),
              })
            }
          />
        </Suspense>
        {previewNotification && (
          <Suspense fallback={<LoadingFallback variant="modal" label="Loading preview..." />}>
            <NotificationPreviewModal
              notification={previewNotification}
              onClose={() => setPreviewNotification(null)}
            />
          </Suspense>
        )}
        {toastMessage && (
          <div className="fixed bottom-5 right-5 z-50 bg-slate-900 dark:bg-slate-800 border border-slate-800 dark:border-slate-700 text-white text-xs font-medium px-4 py-3 rounded-md shadow-lg max-w-sm">
            {toastMessage}
          </div>
        )}
      </>
    );
  }

  // Filtered views for VA Command Center
  const scopedTasks = tasks.filter((t) => {
    if (navSection === 'business' && activeBusiness && t.businessId !== activeBusiness.id) {
      return false;
    }
    if (statusFilter !== 'All' && t.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        t.title.toLowerCase().includes(q) ||
        t.businessName.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const scopedMilestones =
    navSection === 'business' && activeBusiness
      ? milestones.filter((m) => m.businessId === activeBusiness.id)
      : milestones;

  const scopedNeeds =
    navSection === 'business' && activeBusiness
      ? needs.filter((n) => n.businessId === activeBusiness.id)
      : needs;

  const scopedNotifications =
    navSection === 'business' && activeBusiness
      ? notifications.filter((n) => n.businessId === activeBusiness.id)
      : notifications;

  const scopedAppointments =
    navSection === 'business' && activeBusiness
      ? appointments.filter((a) => a.businessId === activeBusiness.id)
      : appointments;

  const scopedPayments =
    navSection === 'business' && activeBusiness
      ? payments.filter((p) => p.businessId === activeBusiness.id)
      : payments;

  const openNeedsCount = needs.filter((n) => n.status === 'Open').length;
  const openAppointmentsCount = appointments.filter(
    (a) => a.status === 'Requested' || a.status === 'Confirmed'
  ).length;
  const pendingPaymentsCount = payments.filter(
    (p) => p.status === 'Pending' || p.status === 'Failed'
  ).length;
  const unreadClientMessagesCount = messages.filter(
    (m) => m.senderRole === 'client' && !m.readByRecipient
  ).length;

  const activeClientsCount = businesses.filter((b) => b.status === 'Active').length;
  const overdueTasks = [...openTasks]
    .filter((t) => Boolean(t.dueDate) && t.dueDate < todayStr)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const tasksDueToday = openTasks.filter((t) => t.dueDate === todayStr);
  const todaysWorkTasks = [...overdueTasks, ...tasksDueToday];
  const unpaidInvoicesCount = pendingPaymentsCount;

  const breadcrumbLabel =
    navSection === 'overview'
      ? 'Overview'
      : navSection === 'super_admin'
        ? 'Super Admin Console'
        : navSection === 'business' && activeBusiness
          ? activeBusiness.name
          : navSection === 'tasks'
            ? 'All Tasks'
            : navSection === 'milestones'
              ? 'Project Timelines'
              : navSection === 'calendar'
                ? 'Calendar'
                : navSection === 'needs'
                  ? 'Client Needs'
                  : navSection === 'appointments'
                    ? 'Appointments'
                    : navSection === 'services'
                      ? 'Service Packages'
                      : navSection === 'payments'
                        ? 'Payments & Subscriptions'
                        : navSection === 'messages'
                          ? 'Client Messages'
                          : navSection === 'whatsapp'
                            ? 'WhatsApp'
                            : navSection === 'metricool'
                              ? 'Metricool'
                              : navSection === 'social'
                                ? 'Social Accounts'
                                : navSection === 'va_assistants'
                                  ? 'VA Services Hub'
                                  : navSection === 'ecommerce'
                                    ? 'WooCommerce & Shopify'
                                    : navSection === 'docs'
                                      ? 'Google Docs'
                                      : navSection === 'sheets'
                                        ? 'Google Sheets'
                                        : navSection === 'gmail'
                                          ? 'Gmail Inbox'
                                          : navSection === 'notifications'
                                            ? 'Status Notifications'
                                            : navSection === 'backups'
                                              ? 'Client Backups'
                                              : 'Automation Rules';

  const navLinkClass = (active: boolean) =>
    `w-full flex items-center ${
      sidebarCollapsed ? 'lg:justify-center lg:px-2' : 'justify-between px-3'
    } justify-between px-3 py-2 text-sm font-medium rounded-md transition-colors ${
      active
        ? 'bg-[#162C4E] text-white'
        : 'text-slate-300 hover:text-white hover:bg-white/5'
    }`;

  return (
    <div className="min-h-screen bg-[#F4F6F9] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex overflow-x-hidden">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/60 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Left Navy Sidebar (Collapsible on Desktop, Compact Drawer on Mobile) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-[100dvh] lg:h-screen bg-[#0B192C] text-slate-200 border-r border-[#162944] flex flex-col justify-between transition-all duration-200 ${
          sidebarCollapsed
            ? 'w-[260px] max-w-[80vw] lg:w-[72px]'
            : 'w-[260px] max-w-[80vw] lg:w-[256px]'
        } ${mobileNavOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          <div
            className={`px-4 py-3.5 border-b border-[#162944] flex items-center shrink-0 ${
              sidebarCollapsed ? 'justify-between lg:justify-center' : 'justify-between'
            }`}
          >
            <span
              className={`text-lg font-bold tracking-tight text-white whitespace-nowrap ${
                sidebarCollapsed ? 'lg:hidden' : ''
              }`}
            >
              Deskline
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSidebarCollapsed((c) => !c)}
                className="hidden lg:inline-flex p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded transition-colors"
                title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                {sidebarCollapsed ? (
                  <PanelLeftOpen className="w-4 h-4" />
                ) : (
                  <PanelLeftClose className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="lg:hidden p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded"
                aria-label="Close navigation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <nav
            aria-label="Sidebar navigation"
            className="p-2.5 space-y-2.5 overflow-y-auto flex-1 min-h-0"
          >
            {/* 1. Home */}
            <div>
              <button
                type="button"
                onClick={() => toggleSidebarGroup('home')}
                aria-expanded={openSidebarGroups.home}
                className={`w-full flex items-center justify-between px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-200 transition-colors ${
                  sidebarCollapsed ? 'lg:hidden' : ''
                }`}
              >
                <span>Home</span>
                {openSidebarGroups.home ? (
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                )}
              </button>
              <div
                className={`mt-1 space-y-1 ${
                  openSidebarGroups.home ? 'block' : sidebarCollapsed ? 'hidden lg:block' : 'hidden'
                }`}
              >
                <button
                  type="button"
                  title="Overview"
                  onClick={() => {
                    setNavSection('overview');
                    setSelectedBusinessId(null);
                    setMobileNavOpen(false);
                  }}
                  className={navLinkClass(navSection === 'overview')}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <LayoutDashboard className="w-4 h-4 shrink-0" />
                    <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Overview</span>
                  </span>
                </button>
              </div>
            </div>

            {/* 2. Work */}
            <div className="pt-2 border-t border-[#162944]">
              <button
                type="button"
                onClick={() => toggleSidebarGroup('work')}
                aria-expanded={openSidebarGroups.work}
                className={`w-full flex items-center justify-between px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-200 transition-colors ${
                  sidebarCollapsed ? 'lg:hidden' : ''
                }`}
              >
                <span>Work</span>
                {openSidebarGroups.work ? (
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                )}
              </button>
              <div
                className={`mt-1 space-y-1 ${
                  openSidebarGroups.work ? 'block' : sidebarCollapsed ? 'hidden lg:block' : 'hidden'
                }`}
              >
                <button
                  type="button"
                  title="All Tasks"
                  onClick={() => {
                    setNavSection('tasks');
                    setSelectedBusinessId(null);
                    setMobileNavOpen(false);
                  }}
                  className={navLinkClass(navSection === 'tasks')}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <ClipboardList className="w-4 h-4 shrink-0" />
                    <span className={sidebarCollapsed ? 'lg:hidden' : ''}>All Tasks</span>
                  </span>
                  <span
                    className={`text-xs font-mono tabular-nums text-slate-400 ${
                      sidebarCollapsed ? 'lg:hidden' : ''
                    }`}
                  >
                    {openTasks.length}
                  </span>
                </button>

                <button
                  type="button"
                  title="Timelines"
                  onClick={() => {
                    setNavSection('milestones');
                    setSelectedBusinessId(null);
                    setMobileNavOpen(false);
                  }}
                  className={navLinkClass(navSection === 'milestones')}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <CalendarRange className="w-4 h-4 shrink-0" />
                    <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Timelines</span>
                  </span>
                  <span
                    className={`text-xs font-mono tabular-nums text-slate-400 ${
                      sidebarCollapsed ? 'lg:hidden' : ''
                    }`}
                  >
                    {milestones.length}
                  </span>
                </button>

                <button
                  type="button"
                  title="Client Needs"
                  onClick={() => {
                    setNavSection('needs');
                    setSelectedBusinessId(null);
                    setMobileNavOpen(false);
                  }}
                  className={navLinkClass(navSection === 'needs')}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Inbox className="w-4 h-4 shrink-0" />
                    <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Client Needs</span>
                  </span>
                  <span
                    className={`text-xs font-mono tabular-nums text-slate-400 ${
                      sidebarCollapsed ? 'lg:hidden' : ''
                    }`}
                  >
                    {openNeedsCount}
                  </span>
                </button>

                <button
                  type="button"
                  title="Calendar"
                  onClick={() => {
                    setNavSection('calendar');
                    setSelectedBusinessId(null);
                    setMobileNavOpen(false);
                  }}
                  className={navLinkClass(navSection === 'calendar')}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Calendar className="w-4 h-4 shrink-0" />
                    <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Calendar</span>
                  </span>
                  <span
                    className={`text-xs font-mono tabular-nums text-slate-400 ${
                      sidebarCollapsed ? 'lg:hidden' : ''
                    }`}
                  >
                    {openAppointmentsCount +
                      openTasks.filter((t) => Boolean(t.dueDate)).length}
                  </span>
                </button>

                <button
                  type="button"
                  title="Appointments"
                  onClick={() => {
                    setNavSection('appointments');
                    setSelectedBusinessId(null);
                    setMobileNavOpen(false);
                  }}
                  className={navLinkClass(navSection === 'appointments')}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <CalendarClock className="w-4 h-4 shrink-0" />
                    <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Appointments</span>
                  </span>
                  <span
                    className={`text-xs font-mono tabular-nums text-slate-400 ${
                      sidebarCollapsed ? 'lg:hidden' : ''
                    }`}
                  >
                    {openAppointmentsCount}
                  </span>
                </button>
              </div>
            </div>

            {/* 3. Clients */}
            <div className="pt-2 border-t border-[#162944]">
              <button
                type="button"
                onClick={() => toggleSidebarGroup('clients')}
                aria-expanded={openSidebarGroups.clients}
                className={`w-full flex items-center justify-between px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-200 transition-colors ${
                  sidebarCollapsed ? 'lg:hidden' : ''
                }`}
              >
                <span>Clients</span>
                {openSidebarGroups.clients ? (
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                )}
              </button>
              <div
                className={`mt-1 space-y-1 ${
                  openSidebarGroups.clients ? 'block' : sidebarCollapsed ? 'hidden lg:block' : 'hidden'
                }`}
              >
                <button
                  type="button"
                  title="Client Messages"
                  onClick={() => {
                    setNavSection('messages');
                    setSelectedBusinessId(null);
                    setMobileNavOpen(false);
                  }}
                  className={navLinkClass(navSection === 'messages')}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <MessageSquare className="w-4 h-4 shrink-0" />
                    <span className={sidebarCollapsed ? 'lg:hidden' : ''}>
                      Client Messages
                    </span>
                  </span>
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      unreadClientMessagesCount > 0
                        ? 'text-blue-300 font-semibold'
                        : 'text-slate-400'
                    } ${sidebarCollapsed ? 'lg:hidden' : ''}`}
                  >
                    {unreadClientMessagesCount > 0
                      ? unreadClientMessagesCount
                      : messages.length}
                  </span>
                </button>

                <button
                  type="button"
                  title="WhatsApp"
                  onClick={() => {
                    setNavSection('whatsapp');
                    setSelectedBusinessId(null);
                    setMobileNavOpen(false);
                  }}
                  className={navLinkClass(navSection === 'whatsapp')}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <MessageCircle className="w-4 h-4 shrink-0 text-emerald-400" />
                    <span className={sidebarCollapsed ? 'lg:hidden' : ''}>WhatsApp</span>
                  </span>
                  <span
                    className={`text-xs font-mono tabular-nums text-slate-400 ${
                      sidebarCollapsed ? 'lg:hidden' : ''
                    }`}
                  >
                    {businesses.filter((b) => isValidWhatsappPhone(b.clientWhatsapp)).length}
                  </span>
                </button>

                {/* Client Businesses Directory */}
                <div className="pt-2">
                  <div
                    className={`px-3 mb-1.5 flex items-center ${
                      sidebarCollapsed ? 'lg:justify-center' : 'justify-between'
                    } justify-between`}
                  >
                    <span
                      className={`text-xs font-semibold text-slate-400 ${
                        sidebarCollapsed ? 'lg:hidden' : ''
                      }`}
                    >
                      Client Businesses
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingBusiness(null);
                        setBusinessModalOpen(true);
                        setMobileNavOpen(false);
                      }}
                      className="p-1 text-slate-300 hover:text-white rounded hover:bg-white/10 transition-colors"
                      title="Add Client"
                      aria-label="Add Client"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {businesses.length === 0 ? (
                    <div
                      className={`px-3 py-1.5 text-xs text-slate-400 ${
                        sidebarCollapsed ? 'lg:hidden' : ''
                      }`}
                    >
                      No clients added yet.
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {businesses.map((biz) => {
                        const activeCount = tasks.filter(
                          (t) =>
                            t.businessId === biz.id &&
                            t.status !== 'Completed' &&
                            t.status !== 'Archive'
                        ).length;
                        const isSelected =
                          navSection === 'business' && selectedBusinessId === biz.id;
                        return (
                          <button
                            key={biz.id}
                            type="button"
                            title={biz.name}
                            onClick={() => {
                              setSelectedBusinessId(biz.id);
                              setNavSection('business');
                              setBusinessTab('tasks');
                              setMobileNavOpen(false);
                            }}
                            className={`w-full flex items-center ${
                              sidebarCollapsed
                                ? 'lg:justify-center lg:px-2'
                                : 'justify-between px-3'
                            } justify-between gap-2 px-3 py-2 text-sm rounded-md transition-colors ${
                              isSelected
                                ? 'bg-blue-600/25 text-white font-semibold'
                                : 'text-slate-300 hover:text-white hover:bg-white/5'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <Avatar src={biz.avatarUrl} name={biz.name} size="sm" />
                              <span
                                className={`truncate ${
                                  sidebarCollapsed ? 'lg:hidden' : ''
                                }`}
                              >
                                {biz.name}
                              </span>
                            </span>
                            <span
                              className={`text-xs font-mono tabular-nums text-slate-400 shrink-0 ${
                                sidebarCollapsed ? 'lg:hidden' : ''
                              }`}
                            >
                              {activeCount}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 4. VA Departments */}
            <div className="pt-2 border-t border-[#162944]">
              <button
                type="button"
                onClick={() => toggleSidebarGroup('va_departments')}
                aria-expanded={openSidebarGroups.va_departments}
                className={`w-full flex items-center justify-between px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-200 transition-colors ${
                  sidebarCollapsed ? 'lg:hidden' : ''
                }`}
              >
                <span>VA Departments</span>
                {openSidebarGroups.va_departments ? (
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                )}
              </button>
              <div
                className={`mt-1 space-y-1 ${
                  openSidebarGroups.va_departments
                    ? 'block'
                    : sidebarCollapsed
                      ? 'hidden lg:block'
                      : 'hidden'
                }`}
              >
                <button
                  type="button"
                  title="VA Services Hub"
                  onClick={() => {
                    setNavSection('va_assistants');
                    setSelectedVaDepartment('all');
                    setSelectedBusinessId(null);
                    setMobileNavOpen(false);
                  }}
                  className={navLinkClass(
                    navSection === 'va_assistants' && selectedVaDepartment === 'all'
                  )}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Briefcase className="w-4 h-4 shrink-0 text-indigo-400" />
                    <span className={sidebarCollapsed ? 'lg:hidden' : ''}>VA Services</span>
                  </span>
                  <span
                    className={`text-xs font-mono tabular-nums text-slate-400 ${
                      sidebarCollapsed ? 'lg:hidden' : ''
                    }`}
                  >
                    {vaWorkItems.filter((w) => w.status !== 'Delivered').length}
                  </span>
                </button>

                {/* 8 Departments + nested connected tools */}
                {VA_SPECIALTIES.map((spec) => {
                  const deptCount = vaWorkItems.filter(
                    (w) =>
                      w.status !== 'Delivered' && normalizeVaType(w.vaType) === spec.id
                  ).length;
                  const isDeptActive =
                    navSection === 'va_assistants' && selectedVaDepartment === spec.id;

                  return (
                    <div key={spec.id} className="space-y-0.5">
                      <button
                        type="button"
                        title={`${spec.label} Department`}
                        onClick={() => {
                          setSelectedVaDepartment(spec.id);
                          setNavSection('va_assistants');
                          setSelectedBusinessId(null);
                          setMobileNavOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 pl-6 pr-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                          sidebarCollapsed ? 'lg:hidden' : ''
                        } ${
                          isDeptActive
                            ? 'bg-[#162C4E] text-white'
                            : 'text-slate-300 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0 truncate">
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              isDeptActive ? 'bg-blue-400' : 'bg-slate-500'
                            }`}
                          />
                          <span className="truncate">{spec.label}</span>
                        </span>
                        {deptCount > 0 && (
                          <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                            {deptCount}
                          </span>
                        )}
                      </button>

                      {spec.id === 'social_media' && (
                        <>
                          <button
                            type="button"
                            title="Social Accounts"
                            onClick={() => {
                              setNavSection('social');
                              setSelectedBusinessId(null);
                              setMobileNavOpen(false);
                            }}
                            className={`w-full flex items-center ${
                              sidebarCollapsed
                                ? 'lg:justify-center lg:px-2 pl-8 pr-3'
                                : 'justify-between pl-8 pr-3'
                            } justify-between py-1.5 text-xs font-medium rounded-md transition-colors ${
                              navSection === 'social'
                                ? 'bg-[#162C4E] text-white'
                                : 'text-slate-300 hover:text-white hover:bg-white/5'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <Share2 className="w-3.5 h-3.5 shrink-0 text-sky-400" />
                              <span className={sidebarCollapsed ? 'lg:hidden' : ''}>
                                Social Accounts
                              </span>
                            </span>
                            <span
                              className={`text-[11px] font-mono tabular-nums text-slate-400 ${
                                sidebarCollapsed ? 'lg:hidden' : ''
                              }`}
                            >
                              {socialAccounts.length}
                            </span>
                          </button>

                          <button
                            type="button"
                            title="Metricool"
                            onClick={() => {
                              setNavSection('metricool');
                              setSelectedBusinessId(null);
                              setMobileNavOpen(false);
                            }}
                            className={`w-full flex items-center ${
                              sidebarCollapsed
                                ? 'lg:justify-center lg:px-2 pl-8 pr-3'
                                : 'justify-between pl-8 pr-3'
                            } justify-between py-1.5 text-xs font-medium rounded-md transition-colors ${
                              navSection === 'metricool'
                                ? 'bg-[#162C4E] text-white'
                                : 'text-slate-300 hover:text-white hover:bg-white/5'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <BarChart3 className="w-3.5 h-3.5 shrink-0 text-blue-400" />
                              <span className={sidebarCollapsed ? 'lg:hidden' : ''}>
                                Metricool
                              </span>
                            </span>
                            <span
                              className={`text-[11px] font-mono tabular-nums text-slate-400 ${
                                sidebarCollapsed ? 'lg:hidden' : ''
                              }`}
                            >
                              {
                                businesses.filter(
                                  (b) =>
                                    (b.metricoolStatus ??
                                      (isValidHttpUrl(b.metricoolUrl)
                                        ? 'Connected'
                                        : 'Needs Setup')) === 'Connected'
                                ).length
                              }
                            </span>
                          </button>
                        </>
                      )}

                      {spec.id === 'ecommerce' && (
                        <button
                          type="button"
                          title="WooCommerce & Shopify Stores"
                          onClick={() => {
                            setNavSection('ecommerce');
                            setSelectedBusinessId(null);
                            setMobileNavOpen(false);
                          }}
                          className={`w-full flex items-center ${
                            sidebarCollapsed
                              ? 'lg:justify-center lg:px-2 pl-8 pr-3'
                              : 'justify-between pl-8 pr-3'
                          } justify-between py-1.5 text-xs font-medium rounded-md transition-colors ${
                            navSection === 'ecommerce'
                              ? 'bg-[#162C4E] text-white'
                              : 'text-slate-300 hover:text-white hover:bg-white/5'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <ShoppingBag className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                            <span className={sidebarCollapsed ? 'lg:hidden' : ''}>
                              Stores
                            </span>
                          </span>
                          <span
                            className={`text-[11px] font-mono tabular-nums text-slate-400 ${
                              sidebarCollapsed ? 'lg:hidden' : ''
                            }`}
                          >
                            {ecommerceStores.length}
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 5. Money */}
            <div className="pt-2 border-t border-[#162944]">
              <button
                type="button"
                onClick={() => toggleSidebarGroup('money')}
                aria-expanded={openSidebarGroups.money}
                className={`w-full flex items-center justify-between px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-200 transition-colors ${
                  sidebarCollapsed ? 'lg:hidden' : ''
                }`}
              >
                <span>Money</span>
                {openSidebarGroups.money ? (
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                )}
              </button>
              <div
                className={`mt-1 space-y-1 ${
                  openSidebarGroups.money ? 'block' : sidebarCollapsed ? 'hidden lg:block' : 'hidden'
                }`}
              >
                <button
                  type="button"
                  title="Services"
                  onClick={() => {
                    setNavSection('services');
                    setSelectedBusinessId(null);
                    setMobileNavOpen(false);
                  }}
                  className={navLinkClass(navSection === 'services')}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Layers className="w-4 h-4 shrink-0" />
                    <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Services</span>
                  </span>
                  <span
                    className={`text-xs font-mono tabular-nums text-slate-400 ${
                      sidebarCollapsed ? 'lg:hidden' : ''
                    }`}
                  >
                    {services.filter((s) => s.isActive).length}
                  </span>
                </button>

                <button
                  type="button"
                  title="Payments"
                  onClick={() => {
                    setNavSection('payments');
                    setSelectedBusinessId(null);
                    setMobileNavOpen(false);
                  }}
                  className={navLinkClass(navSection === 'payments')}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <CreditCard className="w-4 h-4 shrink-0" />
                    <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Payments</span>
                  </span>
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      pendingPaymentsCount > 0 ? 'text-amber-300 font-semibold' : 'text-slate-400'
                    } ${sidebarCollapsed ? 'lg:hidden' : ''}`}
                  >
                    {pendingPaymentsCount > 0 ? pendingPaymentsCount : payments.length}
                  </span>
                </button>
              </div>
            </div>

            {/* 6. Connected Apps */}
            <div className="pt-2 border-t border-[#162944]">
              <button
                type="button"
                onClick={() => toggleSidebarGroup('connected_apps')}
                aria-expanded={openSidebarGroups.connected_apps}
                className={`w-full flex items-center justify-between px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-200 transition-colors ${
                  sidebarCollapsed ? 'lg:hidden' : ''
                }`}
              >
                <span>Connected Apps</span>
                {openSidebarGroups.connected_apps ? (
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                )}
              </button>
              <div
                className={`mt-1 space-y-1 ${
                  openSidebarGroups.connected_apps
                    ? 'block'
                    : sidebarCollapsed
                      ? 'hidden lg:block'
                      : 'hidden'
                }`}
              >
                <button
                  type="button"
                  title="Google Docs"
                  onClick={() => {
                    setNavSection('docs');
                    setSelectedBusinessId(null);
                    setMobileNavOpen(false);
                  }}
                  className={navLinkClass(navSection === 'docs')}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <FileText className="w-4 h-4 shrink-0 text-blue-400" />
                    <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Google Docs</span>
                  </span>
                  <span
                    className={`text-xs ${
                      docsServiceToken
                        ? 'text-emerald-300'
                        : googleTokenExpired
                          ? 'text-amber-300 font-semibold'
                          : 'text-slate-400'
                    } ${sidebarCollapsed ? 'lg:hidden' : ''}`}
                  >
                    {docsServiceToken ? 'Linked' : googleTokenExpired ? 'Reconnect' : 'Connect'}
                  </span>
                </button>

                <button
                  type="button"
                  title="Google Sheets"
                  onClick={() => {
                    setNavSection('sheets');
                    setSelectedBusinessId(null);
                    setMobileNavOpen(false);
                  }}
                  className={navLinkClass(navSection === 'sheets')}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <FileSpreadsheet className="w-4 h-4 shrink-0 text-emerald-400" />
                    <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Google Sheets</span>
                  </span>
                  <span
                    className={`text-xs ${
                      sheetsServiceToken
                        ? 'text-emerald-300'
                        : googleTokenExpired
                          ? 'text-amber-300 font-semibold'
                          : 'text-slate-400'
                    } ${sidebarCollapsed ? 'lg:hidden' : ''}`}
                  >
                    {sheetsServiceToken ? 'Linked' : googleTokenExpired ? 'Reconnect' : 'Connect'}
                  </span>
                </button>

                <button
                  type="button"
                  title="Gmail Inbox"
                  onClick={() => {
                    setNavSection('gmail');
                    setSelectedBusinessId(null);
                    setMobileNavOpen(false);
                  }}
                  className={navLinkClass(navSection === 'gmail')}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Mail className="w-4 h-4 shrink-0" />
                    <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Gmail Inbox</span>
                  </span>
                  <span
                    className={`text-xs ${
                      gmailServiceToken
                        ? 'text-emerald-300'
                        : googleTokenExpired
                          ? 'text-amber-300 font-semibold'
                          : 'text-slate-400'
                    } ${sidebarCollapsed ? 'lg:hidden' : ''}`}
                  >
                    {gmailServiceToken ? 'Linked' : googleTokenExpired ? 'Reconnect' : 'Connect'}
                  </span>
                </button>
              </div>
            </div>

            {/* 7. Settings */}
            <div className="pt-2 border-t border-[#162944]">
              <button
                type="button"
                onClick={() => toggleSidebarGroup('settings')}
                aria-expanded={openSidebarGroups.settings}
                className={`w-full flex items-center justify-between px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-200 transition-colors ${
                  sidebarCollapsed ? 'lg:hidden' : ''
                }`}
              >
                <span>Settings</span>
                {openSidebarGroups.settings ? (
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                )}
              </button>
              <div
                className={`mt-1 space-y-1 ${
                  openSidebarGroups.settings
                    ? 'block'
                    : sidebarCollapsed
                      ? 'hidden lg:block'
                      : 'hidden'
                }`}
              >
                <button
                  type="button"
                  title="Notifications"
                  onClick={() => {
                    setNavSection('notifications');
                    setSelectedBusinessId(null);
                    setMobileNavOpen(false);
                  }}
                  className={navLinkClass(navSection === 'notifications')}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Bell className="w-4 h-4 shrink-0" />
                    <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Notifications</span>
                  </span>
                  <span
                    className={`text-xs font-mono tabular-nums text-slate-400 ${
                      sidebarCollapsed ? 'lg:hidden' : ''
                    }`}
                  >
                    {notifications.length}
                  </span>
                </button>

                <button
                  type="button"
                  title="Automation Rules"
                  onClick={() => {
                    setNavSection('automation');
                    setSelectedBusinessId(null);
                    setMobileNavOpen(false);
                  }}
                  className={navLinkClass(navSection === 'automation')}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Settings className="w-4 h-4 shrink-0" />
                    <span className={sidebarCollapsed ? 'lg:hidden' : ''}>
                      Automation Rules
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  title="Client Backups"
                  onClick={() => {
                    setNavSection('backups');
                    setSelectedBusinessId(null);
                    setMobileNavOpen(false);
                  }}
                  className={navLinkClass(navSection === 'backups')}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <ArchiveRestore className="w-4 h-4 shrink-0" />
                    <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Backups</span>
                  </span>
                  {clientBackups.length > 0 && (
                    <span
                      className={`text-xs font-mono tabular-nums text-slate-400 ${
                        sidebarCollapsed ? 'lg:hidden' : ''
                      }`}
                    >
                      {clientBackups.length}
                    </span>
                  )}
                </button>

                {isSuperAdmin && (
                  <button
                    type="button"
                    title="Super Admin Console"
                    onClick={() => {
                      setNavSection('super_admin');
                      setSelectedBusinessId(null);
                      setMobileNavOpen(false);
                    }}
                    className={navLinkClass(navSection === 'super_admin')}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <ShieldCheck className="w-4 h-4 shrink-0 text-blue-400" />
                      <span className={sidebarCollapsed ? 'lg:hidden' : ''}>
                        Super Admin
                      </span>
                    </span>
                    {platformUsers.length > 0 && (
                      <span
                        className={`text-xs font-mono tabular-nums text-blue-300 ${
                          sidebarCollapsed ? 'lg:hidden' : ''
                        }`}
                      >
                        {platformUsers.length}
                      </span>
                    )}
                  </button>
                )}
              </div>
            </div>
          </nav>
        </div>

        <InstallDesklinePrompt
          variant="sidebar"
          collapsed={sidebarCollapsed}
          onCloseMobileDrawer={() => setMobileNavOpen(false)}
        />

        <div
          className={`p-3 border-t border-[#162944] shrink-0 bg-[#0B192C] flex items-center ${
            sidebarCollapsed ? 'lg:justify-center' : 'justify-between'
          } justify-between gap-2`}
        >
          <button
            type="button"
            onClick={() => {
              setMyContactModalOpen(true);
              setMobileNavOpen(false);
            }}
            className={`flex items-center gap-2.5 min-w-0 text-left rounded-md p-1 -m-1 hover:bg-white/10 transition-colors ${
              sidebarCollapsed ? 'lg:hidden' : 'flex-1'
            }`}
            title="Edit my contact information"
          >
            <Avatar
              src={userProfile?.photoUrl || user.photoURL || '/src/assets/images/avatar_va_lead_1795875778467.jpg'}
              name={userProfile?.displayName || user.displayName || user.email || 'VA'}
              size="sm"
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate flex items-center gap-1.5">
                <span className="truncate">
                  {userProfile?.displayName || user.displayName || 'Assistant'}
                </span>
                {isSuperAdmin && (
                  <ShieldCheck
                    className="w-3.5 h-3.5 text-blue-400 shrink-0"
                    aria-label="Super Admin"
                  />
                )}
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {isSuperAdmin
                  ? 'Super Admin'
                  : userProfile?.phone || userProfile?.contactEmail || user.email}
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="p-1.5 text-slate-300 hover:text-white rounded hover:bg-white/10 shrink-0"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-[#0F213B] border-b border-[#1A3152] text-white sticky top-0 z-20">
          <div className="px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden p-1.5 text-slate-200 hover:text-white rounded border border-white/15 bg-white/10 shrink-0"
                aria-label="Open navigation"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="text-sm text-slate-300 truncate min-w-0 flex items-center gap-2">
                <span className="hidden sm:inline">Deskline</span>
                <span className="hidden sm:inline text-slate-500">/</span>
                <span className="font-semibold text-white truncate">
                  {breadcrumbLabel}
                </span>
                {isSuperAdmin && (
                  <button
                    type="button"
                    onClick={() => setNavSection('super_admin')}
                    className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-blue-200 bg-blue-500/20 border border-blue-400/30 rounded hover:bg-blue-500/30 transition-colors whitespace-nowrap shrink-0"
                  >
                    <ShieldCheck className="w-3 h-3" />
                    Super Admin
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <ThemeToggleButton
                theme={theme}
                onToggle={toggleTheme}
                tone="navy"
                compact
              />
              <button
                type="button"
                onClick={() => setMyContactModalOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-slate-100 bg-white/10 border border-white/15 hover:bg-white/20 rounded-md transition-colors whitespace-nowrap shrink-0"
                title="Add or update your contact information"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>My Contact</span>
              </button>
              {businesses.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const target = activeBusiness ?? businesses[0];
                    setPreviewBusinessId(target.id);
                    setWorkspaceMode('client_portal');
                  }}
                  className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-100 bg-white/10 border border-white/15 hover:bg-white/20 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Client Portal View
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setEditingBusiness(null);
                  setBusinessModalOpen(true);
                }}
                className="inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 text-xs font-medium text-slate-100 bg-white/10 border border-white/15 hover:bg-white/20 rounded-md transition-colors whitespace-nowrap shrink-0"
                title="Add Client"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Add Client</span>
                <span className="sm:hidden">Client</span>
              </button>
              {businesses.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingTask(null);
                    setConvertingNeed(null);
                    setTaskModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md transition-colors whitespace-nowrap shrink-0"
                  title="New Task"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">New Task</span>
                  <span className="sm:hidden">Task</span>
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 pb-20 md:pb-6 max-w-7xl w-full mx-auto space-y-6">
          {/* Live Active Task Timer Bar */}
          {activeTimer && (
            <div className="bg-[#0F213B] text-white border border-blue-500/40 rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-blue-200">
                    Tracking Time · {activeTimer.businessName}
                  </div>
                  <div className="text-sm font-semibold text-white truncate">
                    {activeTimer.taskTitle}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
                <span className="font-mono tabular-nums text-base font-bold text-white">
                  {formatElapsedClock(Math.max(0, timerNowMs - activeTimer.startedAtMs))}
                </span>
                <button
                  type="button"
                  disabled={timerSavingId === activeTimer.taskId}
                  onClick={() => handleStopTaskTimer(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors whitespace-nowrap disabled:opacity-50"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  {timerSavingId === activeTimer.taskId ? 'Saving...' : 'Stop & Log'}
                </button>
              </div>
            </div>
          )}

          {/* Reconnect Google Workspace Session Banner (Fix 3) */}
          {googleTokenExpired && !gmailToken && !wsReconnectDismissed && (
            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                  <span className="font-semibold">Google Workspace session disconnected.</span> For security, Gmail, Calendar, Docs, and Sheets access tokens clear when you refresh the page. Reconnect when ready to sync.
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => handleConnectGoogleWorkspace('all')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-md whitespace-nowrap disabled:opacity-50"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reconnect Google
                </button>
                <button
                  type="button"
                  onClick={() => setWsReconnectDismissed(true)}
                  className="p-1 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 rounded"
                  aria-label="Dismiss reconnect prompt"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Loading Skeleton */}
          {dataLoading && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-24 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg animate-pulse"
                  />
                ))}
              </div>
              <div className="h-64 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg animate-pulse" />
            </div>
          )}

          {/* Empty First-Time State */}
          {!dataLoading &&
            businesses.length === 0 &&
            navSection !== 'super_admin' &&
            navSection !== 'calendar' &&
            navSection !== 'services' &&
            navSection !== 'messages' &&
            navSection !== 'whatsapp' &&
            navSection !== 'metricool' &&
            navSection !== 'social' &&
            navSection !== 'va_assistants' &&
            navSection !== 'ecommerce' &&
            navSection !== 'docs' &&
            navSection !== 'sheets' &&
            navSection !== 'gmail' &&
            navSection !== 'automation' &&
            navSection !== 'backups' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-8 sm:p-12 text-center max-w-2xl mx-auto mt-4 sm:mt-8">
                <Building2 className="w-10 h-10 text-slate-400 dark:text-slate-500 mx-auto" />
                <h2 className="mt-4 text-lg font-semibold text-slate-900 dark:text-slate-100">
                  No Clients Added Yet
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
                  Your workspace is clean and ready. Add your first client business, configure your Basic, Standard, or Premium service packages, or invite a client to register.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBusiness(null);
                      setBusinessModalOpen(true);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    Add Client
                  </button>
                  {clientBackups.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setNavSection('backups')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-md transition-colors whitespace-nowrap"
                    >
                      <ArchiveRestore className="w-4 h-4" />
                      Restore Backup ({clientBackups.length})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setNavSection('services')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap"
                  >
                    <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    Service Packages
                  </button>
                  <button
                    type="button"
                    onClick={() => setClientRegModalOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap"
                  >
                    <UserPlus className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    Register Client
                  </button>
                </div>
              </div>
            )}

          {/* OVERVIEW SECTION */}
          {!dataLoading && businesses.length > 0 && navSection === 'overview' && (
            <>
              {/* Quick Action Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    Operations Dashboard
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                    Today · {todayStr}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={copyInviteLink}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md whitespace-nowrap shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                  >
                    {copiedId === 'invite_link' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        Invite Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Invite Link
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBusiness(null);
                      setBusinessModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md whitespace-nowrap shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    Add Client
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTask(null);
                      setConvertingNeed(null);
                      setTaskModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md whitespace-nowrap shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    New Task
                  </button>
                </div>
              </div>

              {/* 4 Summary Cards (2 columns on mobile, 4 columns in 1 row on desktop) */}
              <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Active clients
                  </div>
                  <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                    {activeClientsCount}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {businesses.length} total accounts
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Tasks due today
                  </div>
                  <div className="mt-2 text-2xl font-bold text-blue-600 dark:text-blue-400 font-mono tabular-nums">
                    {tasksDueToday.length}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {openTasks.length} open total
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Overdue tasks
                  </div>
                  <div
                    className={`mt-2 text-2xl font-bold font-mono tabular-nums ${
                      overdueTasks.length > 0
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {overdueTasks.length}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {overdueTasks.length > 0 ? 'Needs attention' : 'All caught up'}
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Unpaid invoices
                  </div>
                  <div
                    className={`mt-2 text-2xl font-bold font-mono tabular-nums ${
                      unpaidInvoicesCount > 0
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {unpaidInvoicesCount}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {unpaidInvoicesCount > 0 ? 'Pending review' : 'All settled'}
                  </div>
                </div>
              </section>

              {/* Analytics Charts Grid (Dark-mode themed Recharts + Live Timer entries) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 min-w-0">
                  <Suspense
                    fallback={<LoadingFallback variant="chart" label="Loading productivity chart..." />}
                  >
                    <WeeklyProductivityChart
                      businesses={businesses}
                      tasks={tasks}
                      timeEntries={timeEntries}
                      highlightedBusinessId={chartBizId}
                      theme={theme}
                      onSelectBusiness={(bizId) => {
                        setChartBizId((prev) => (prev === bizId ? 'all' : bizId));
                        setSelectedBusinessId(bizId);
                        setNavSection('business');
                        setBusinessTab('tasks');
                      }}
                    />
                  </Suspense>
                </div>
                <div className="lg:col-span-5 min-w-0">
                  <Suspense
                    fallback={<LoadingFallback variant="chart" label="Loading task status chart..." />}
                  >
                    <TaskStatusChart
                      tasks={tasks}
                      businesses={businesses}
                      selectedBizId={chartBizId}
                      theme={theme}
                      onSelectBizId={setChartBizId}
                      onDrillDownStatus={(status) => {
                        setStatusFilter(status);
                        setNavSection('tasks');
                      }}
                    />
                  </Suspense>
                </div>
              </div>

              {/* Row 1: Today's Work + Upcoming Schedule */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Today’s work
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Overdue and due-today client deliverables
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNavSection('tasks')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                    >
                      All Tasks
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {todaysWorkTasks.length === 0 ? (
                    <div className="p-8 text-center space-y-3">
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                        No tasks due today — create a task.
                      </p>
                      <div className="flex items-center justify-center gap-3 flex-wrap">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTask(null);
                            setConvertingNeed(null);
                            setTaskModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          New Task
                        </button>
                        {openTasks.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setNavSection('tasks')}
                            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                          >
                            View {openTasks.length} upcoming open tasks
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-200 dark:divide-slate-800">
                      {todaysWorkTasks.slice(0, 6).map((task) => {
                        const isOverdue = Boolean(task.dueDate) && task.dueDate < todayStr;
                        return (
                          <div
                            key={task.id}
                            className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                              isOverdue
                                ? 'bg-red-50/40 dark:bg-red-950/15 hover:bg-red-50/70 dark:hover:bg-red-950/25'
                                : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingTask(task);
                                    setTaskModalOpen(true);
                                  }}
                                  className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 text-left truncate max-w-full"
                                >
                                  {task.title}
                                </button>
                              </div>
                              <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                                <span className="font-medium text-slate-700 dark:text-slate-300">
                                  {task.businessName}
                                </span>
                                <span aria-hidden="true">·</span>
                                {isOverdue ? (
                                  <span className="inline-flex items-center gap-1 font-semibold text-red-600 dark:text-red-400 font-mono tabular-nums">
                                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                    Overdue · {task.dueDate}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400 font-mono tabular-nums">
                                    <Clock className="w-3.5 h-3.5 shrink-0" />
                                    Due today
                                  </span>
                                )}
                                <span aria-hidden="true">·</span>
                                <PriorityText priority={task.priority} />
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => setDeliveringTask(task)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-md whitespace-nowrap"
                              >
                                <PackageCheck className="w-3.5 h-3.5" />
                                Deliver
                              </button>
                              <select
                                value={task.status}
                                onChange={(e) =>
                                  handleTaskStatusChange(task, e.target.value as TaskStatus)
                                }
                                aria-label={`Change status for ${task.title}`}
                                className="text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 shrink-0"
                              >
                                <option value="To Do">To do</option>
                                <option value="In Progress">In progress</option>
                                <option value="Awaiting Feedback">Waiting</option>
                                <option value="Completed">Completed</option>
                              </select>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Upcoming schedule
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Next appointments &amp; task deadlines
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNavSection('calendar')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                    >
                      Full Calendar
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {upcomingSchedule.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      No upcoming appointments or deadlines.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-200 dark:divide-slate-800">
                      {upcomingSchedule.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            if (item.task) {
                              setEditingTask(item.task);
                              setTaskModalOpen(true);
                            } else {
                              setSelectedBusinessId(item.businessId);
                              setNavSection('business');
                              setBusinessTab('appointments');
                            }
                          }}
                          className="w-full p-4 text-left flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                              {item.title}
                            </div>
                            <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                              {item.businessName} · {item.meta}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 font-mono tabular-nums">
                              {item.date}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                              {item.time}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              {/* Row 2: Client Overview (Searchable) + Recent Activity */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Client overview
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Tap any client to open their business workspace
                      </p>
                    </div>
                    <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap sm:flex-nowrap">
                      <div className="relative flex-1 sm:w-52">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={clientSearch}
                          onChange={(e) => setClientSearch(e.target.value)}
                          placeholder="Search clients..."
                          className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-md w-full bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                      {(isSuperAdmin || ownerBusinesses.length > 0) && (
                        <button
                          type="button"
                          onClick={() => setClearClientsConfirmOpen(true)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-red-700 dark:text-red-400 bg-white dark:bg-slate-800 border border-red-200 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-md whitespace-nowrap transition-colors"
                          title="Remove all client businesses and their data"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Clear All Clients
                        </button>
                      )}
                    </div>
                  </div>

                  {filteredOverviewClients.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      No clients match "{clientSearch}".
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-200 dark:divide-slate-800">
                      {filteredOverviewClients.map((biz) => {
                        const openCount = tasks.filter(
                          (t) =>
                            t.businessId === biz.id &&
                            t.status !== 'Completed' &&
                            t.status !== 'Archive'
                        ).length;
                        return (
                          <div
                            key={biz.id}
                            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedBusinessId(biz.id);
                                setNavSection('business');
                                setBusinessTab('tasks');
                              }}
                              className="flex items-start gap-3 min-w-0 text-left flex-1"
                            >
                              <Avatar src={biz.avatarUrl} name={biz.name} size="md" />
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                                    {biz.name}
                                  </span>
                                  <span
                                    className="text-slate-300 dark:text-slate-700"
                                    aria-hidden="true"
                                  >
                                    ·
                                  </span>
                                  <BusinessStatusText status={biz.status} />
                                </div>
                                <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                                  <span>{biz.clientName}</span>
                                  {biz.selectedServiceName && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-medium text-blue-600 dark:text-blue-400">
                                        {biz.selectedServiceName} (
                                        {formatBillingCycleLabel(biz.billingCycle)})
                                      </span>
                                    </>
                                  )}
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums">
                                    {openCount} open
                                  </span>
                                </div>
                              </div>
                            </button>

                            <div className="flex items-center gap-2 shrink-0 flex-wrap">
                              {(() => {
                                const waUrl = buildWhatsappUrl(
                                  biz.clientWhatsapp,
                                  `Hi ${biz.clientName}, quick update regarding ${biz.name}.`
                                );
                                if (!waUrl) return null;
                                return (
                                    <a
                                      href={waUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-md whitespace-nowrap transition-colors"
                                      title={`Chat with ${biz.clientName} on WhatsApp`}
                                    >
                                      <MessageCircle className="w-3.5 h-3.5" />
                                      WhatsApp
                                    </a>
                                  );
                                })()}
                              {isValidHttpUrl(biz.metricoolUrl) && (
                                <a
                                  href={biz.metricoolUrl!.trim()}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-md whitespace-nowrap transition-colors"
                                  title={`Open Metricool analytics for ${biz.name}`}
                                >
                                  <BarChart3 className="w-3.5 h-3.5" />
                                  Metricool
                                </a>
                              )}
                              {(isSuperAdmin || biz.ownerId === user.uid) && (
                                <button
                                  type="button"
                                  onClick={() => setEditingClientDetails(biz)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-md whitespace-nowrap transition-colors"
                                  title="Edit client contact details and business info"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  Edit
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => copyPortalLink(biz)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
                              >
                                {copiedId === biz.id ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    Link
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setPreviewBusinessId(biz.id);
                                  setWorkspaceMode('client_portal');
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                Portal
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Recent activity
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Tasks, messages, payments &amp; requests
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNavSection('notifications')}
                      className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                    >
                      Updates Log
                    </button>
                  </div>

                  {recentActivity.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      Recent client and task activity will appear here.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-200 dark:divide-slate-800">
                      {recentActivity.map((act) => (
                        <button
                          key={act.id}
                          type="button"
                          onClick={() => {
                            setSelectedBusinessId(act.businessId);
                            setNavSection('business');
                            setBusinessTab(act.tab);
                          }}
                          className="w-full p-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span
                              className={`font-semibold ${
                                act.tone === 'emerald'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : act.tone === 'amber'
                                    ? 'text-amber-700 dark:text-amber-400'
                                    : act.tone === 'blue'
                                      ? 'text-blue-600 dark:text-blue-400'
                                      : 'text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              {act.label}
                            </span>
                            <span className="text-slate-500 dark:text-slate-400 truncate">
                              {act.businessName}
                            </span>
                          </div>
                          <div className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {act.detail}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              {/* Row 3: Client Messages + Payments & Invoices (Urgent Items First) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Client Messages
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Unread client messages shown first
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNavSection('messages')}
                      className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                    >
                      Open Inbox
                    </button>
                  </div>

                  {urgentOverviewMessages.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      No client messages yet.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-200 dark:divide-slate-800">
                      {urgentOverviewMessages.map((msg) => {
                        const isUnread =
                          msg.senderRole === 'client' && !msg.readByRecipient;
                        return (
                          <button
                            key={msg.id}
                            type="button"
                            onClick={() => {
                              if (isUnread) {
                                handleMarkMessageRead(msg);
                              }
                              setSelectedBusinessId(msg.businessId);
                              setNavSection('business');
                              setBusinessTab('messages');
                            }}
                            className={`w-full p-4 text-left transition-colors ${
                              isUnread
                                ? 'bg-blue-50/55 dark:bg-blue-950/30 hover:bg-blue-50 dark:hover:bg-blue-950/45'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                                {msg.businessName} · {msg.senderName}
                              </span>
                              <span
                                className={`shrink-0 font-semibold ${
                                  isUnread
                                    ? 'text-blue-600 dark:text-blue-400'
                                    : 'text-slate-400 dark:text-slate-500'
                                }`}
                              >
                                {isUnread
                                  ? 'Unread'
                                  : msg.senderRole === 'client'
                                    ? 'Client'
                                    : 'Sent'}
                              </span>
                            </div>
                            <p className="mt-1 text-sm text-slate-700 dark:text-slate-300 truncate">
                              {msg.body}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </section>

                <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Payments &amp; Invoices
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Unpaid and failed items prioritized first
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNavSection('payments')}
                      className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                    >
                      All Payments
                    </button>
                  </div>

                  {urgentOverviewPayments.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      No invoices or payments logged yet.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-200 dark:divide-slate-800">
                      {urgentOverviewPayments.map((pay) => {
                        const isUrgent =
                          pay.status === 'Pending' || pay.status === 'Failed';
                        return (
                          <div
                            key={pay.id}
                            className={`p-4 flex items-center justify-between gap-3 transition-colors ${
                              isUrgent
                                ? 'bg-amber-50/40 dark:bg-amber-950/15'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100 flex-wrap">
                                <span className="truncate">{pay.businessName}</span>
                                <span className="font-mono tabular-nums text-blue-600 dark:text-blue-400">
                                  {formatCurrencyAmount(pay.amount, pay.currency)}
                                </span>
                              </div>
                              <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
                                {pay.paymentMethod} · {pay.referenceCode} ·{' '}
                                <span
                                  className={
                                    pay.status === 'Failed'
                                      ? 'text-red-600 dark:text-red-400 font-semibold'
                                      : pay.status === 'Pending'
                                        ? 'text-amber-700 dark:text-amber-400 font-semibold'
                                        : 'text-emerald-700 dark:text-emerald-400 font-semibold'
                                  }
                                >
                                  {pay.status}
                                </span>
                              </div>
                            </div>

                            {pay.status === 'Pending' ? (
                              <button
                                type="button"
                                onClick={() => handleUpdatePaymentStatus(pay, 'Paid')}
                                className="px-2.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md whitespace-nowrap shrink-0"
                              >
                                Confirm Paid
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setNavSection('payments')}
                                className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap shrink-0"
                              >
                                View
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>
            </>
          )}

          {/* SINGLE BUSINESS WORKSPACE */}
          {!dataLoading &&
            navSection === 'business' &&
            activeBusiness && (
              <>
                <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                    <div className="flex items-start gap-4 min-w-0">
                      <Avatar
                        src={activeBusiness.avatarUrl}
                        name={activeBusiness.name}
                        size="lg"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                            {activeBusiness.name}
                          </h1>
                          <span
                            className="text-slate-300 dark:text-slate-700"
                            aria-hidden="true"
                          >
                            ·
                          </span>
                          <BusinessStatusText status={activeBusiness.status} />
                          {activeBusiness.selectedServiceName && (
                            <>
                              <span
                                className="text-slate-300 dark:text-slate-700"
                                aria-hidden="true"
                              >
                                ·
                              </span>
                              <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                                {activeBusiness.selectedServiceName} (
                                {formatBillingCycleLabel(activeBusiness.billingCycle)})
                              </span>
                            </>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                          <span>{activeBusiness.industry || 'Operations Client'}</span>
                          <span aria-hidden="true">·</span>
                          <span className="break-all">
                            {activeBusiness.clientName} ({activeBusiness.clientEmail})
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {activeBusiness.hoursLoggedMonthly} /{' '}
                            {activeBusiness.retainerHoursMonthly}h retainer
                          </span>
                        </div>
                        {activeBusiness.summaryNotes && (
                          <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
                            {activeBusiness.summaryNotes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap shrink-0">
                      {(() => {
                        const waUrl = buildWhatsappUrl(
                          activeBusiness.clientWhatsapp,
                          `Hi ${activeBusiness.clientName}, reaching out regarding ${activeBusiness.name}.`
                        );
                        if (waUrl) {
                          return (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-md whitespace-nowrap transition-colors"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              WhatsApp
                            </a>
                          );
                        }
                        return (
                          <button
                            type="button"
                            onClick={() => setNavSection('whatsapp')}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
                          >
                            <MessageCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            Add WhatsApp #
                          </button>
                        );
                      })()}
                      {isValidHttpUrl(activeBusiness.metricoolUrl) ? (
                        <a
                          href={activeBusiness.metricoolUrl!.trim()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-md whitespace-nowrap transition-colors"
                        >
                          <BarChart3 className="w-3.5 h-3.5" />
                          Metricool
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setNavSection('metricool')}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
                        >
                          <BarChart3 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                          Link Metricool
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => copyPortalLink(activeBusiness)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Copy Portal Link
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewBusinessId(activeBusiness.id);
                          setWorkspaceMode('client_portal');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Preview Client Portal
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBusiness(activeBusiness);
                          setBusinessModalOpen(true);
                        }}
                        className="px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
                      >
                        Edit Business
                      </button>
                    </div>
                  </div>

                  {/* Business Sub-Navigation */}
                  <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg flex-wrap">
                      {(
                        [
                          { id: 'tasks', label: 'Tasks & Progress' },
                          { id: 'timeline', label: 'Timeline & Milestones' },
                          { id: 'calendar', label: 'Calendar' },
                          { id: 'needs', label: 'Client Needs' },
                          { id: 'appointments', label: 'Appointments' },
                          { id: 'payments', label: 'Payments' },
                          { id: 'messages', label: 'Messages & Delivery' },
                          { id: 'departments', label: 'Departments' },
                          { id: 'social', label: 'Social Accounts' },
                          { id: 'ecommerce', label: 'Woo & Shopify' },
                          { id: 'access', label: 'Access Checklist' },
                          { id: 'docs', label: 'Google Docs' },
                          { id: 'sheets', label: 'Google Sheets' },
                          { id: 'gmail', label: 'Client Emails' },
                          { id: 'updates', label: 'Status Updates' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setBusinessTab(tab.id)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                            businessTab === tab.id
                              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      {businessTab === 'timeline' && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMilestone(null);
                            setMilestoneModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          New Milestone
                        </button>
                      )}
                      {businessTab === 'needs' && (
                        <button
                          type="button"
                          onClick={() => setNeedModalOpen(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Log Need
                        </button>
                      )}
                    </div>
                  </div>
                </section>

                {businessTab === 'tasks' && (
                  <TaskWorkspaceTable
                    tasks={scopedTasks}
                    currentUserUid={user.uid}
                    isSuperAdmin={isSuperAdmin}
                    taskViewStyle={taskViewStyle}
                    setTaskViewStyle={setTaskViewStyle}
                    statusFilter={statusFilter}
                    setStatusFilter={setStatusFilter}
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                    activeTimer={activeTimer}
                    timerNowMs={timerNowMs}
                    timerSavingId={timerSavingId}
                    onStartTimer={handleStartTaskTimer}
                    onStopTimer={() => handleStopTaskTimer(true)}
                    onStatusChange={handleTaskStatusChange}
                    onBulkStatusChange={handleBulkUpdateTaskStatus}
                    onBulkDeleteTasks={handleBulkDeleteTasks}
                    onDeliverTask={(task) => setDeliveringTask(task)}
                    onEditTask={(task) => {
                      setEditingTask(task);
                      setTaskModalOpen(true);
                    }}
                    onNewTask={() => {
                      setEditingTask(null);
                      setConvertingNeed(null);
                      setTaskModalOpen(true);
                    }}
                  />
                )}

                {businessTab === 'timeline' && (
                  <Suspense fallback={<LoadingFallback label="Loading timelines..." />}>
                    <TimelineMilestones
                      milestones={scopedMilestones}
                      tasks={tasks}
                      activeTimer={activeTimer}
                      timerNowMs={timerNowMs}
                      timerSavingId={timerSavingId}
                      onStartTimer={handleStartTaskTimer}
                      onStopTimer={() => handleStopTaskTimer(true)}
                      onAddMilestone={() => {
                        setEditingMilestone(null);
                        setMilestoneModalOpen(true);
                      }}
                      onEditMilestone={(ms) => {
                        setEditingMilestone(ms);
                        setMilestoneModalOpen(true);
                      }}
                      onTaskStatusChange={handleTaskStatusChange}
                      onEditTask={(task) => {
                        setEditingTask(task);
                        setTaskModalOpen(true);
                      }}
                    />
                  </Suspense>
                )}

                {businessTab === 'needs' && (
                  <NeedsWorkspaceList
                    needs={scopedNeeds}
                    onAddNeed={() => setNeedModalOpen(true)}
                    onConvertToTask={(need) => {
                      setEditingTask(null);
                      setConvertingNeed(need);
                      setTaskModalOpen(true);
                    }}
                    onFulfill={handleFulfillNeed}
                  />
                )}

                {businessTab === 'calendar' && (
                  <Suspense fallback={<LoadingFallback label="Loading calendar..." />}>
                    <CalendarView
                      mode="va"
                      appointments={scopedAppointments}
                      tasks={tasks.filter((t) => t.businessId === activeBusiness.id)}
                      milestones={scopedMilestones}
                      businesses={businesses}
                      accessToken={calendarServiceToken}
                      tokenExpired={googleTokenExpired}
                      refreshKey={calendarRefreshKey}
                      onConnectGoogle={async () => {
                        await handleConnectGoogleWorkspace('calendar');
                      }}
                      onTokenExpired={() => {
                        clearCachedAccessToken('calendar');
                        const remaining = getGrantedWorkspaceServices();
                        setGrantedServices(remaining);
                        if (remaining.length === 0) setGmailToken(null);
                        setGoogleTokenExpired(true);
                      }}
                      onRequestCalendarAction={(action) =>
                        setPendingCalendarAction(action)
                      }
                      onQuickCreateAppointment={(dateStr) =>
                        setCalendarQuickApptDate(dateStr)
                      }
                      onQuickCreateTask={(dateStr) => {
                        setEditingTask(null);
                        setConvertingNeed(null);
                        setCalendarQuickTaskDate(dateStr);
                        setTaskModalOpen(true);
                      }}
                      onConfirmAppointment={(appt) =>
                        handleUpdateAppointment(appt, { status: 'Confirmed' })
                      }
                      onEditTask={(task) => {
                        setEditingTask(task);
                        setTaskModalOpen(true);
                      }}
                    />
                  </Suspense>
                )}

                {businessTab === 'appointments' && (
                  <Suspense fallback={<LoadingFallback label="Loading appointments..." />}>
                    <AppointmentsView
                      appointments={scopedAppointments}
                      businesses={businesses}
                      defaultBusinessId={activeBusiness.id}
                      onCreateAppointment={handleCreateAppointment}
                      onUpdateAppointment={handleUpdateAppointment}
                      onDeleteAppointment={handleDeleteAppointment}
                    />
                  </Suspense>
                )}

                {businessTab === 'payments' && (
                  <Suspense fallback={<LoadingFallback label="Loading payments..." />}>
                    <PaymentsView
                      payments={scopedPayments}
                      businesses={businesses}
                      services={services}
                      defaultBusinessId={activeBusiness.id}
                      onCreatePayment={handleCreatePayment}
                      onUpdatePaymentStatus={handleUpdatePaymentStatus}
                    />
                  </Suspense>
                )}

                {businessTab === 'messages' && (
                  <Suspense fallback={<LoadingFallback label="Loading messages..." />}>
                    <ClientMessagesView
                      mode="va"
                      businesses={businesses}
                      selectedBusinessId={activeBusiness.id}
                      messages={messages}
                      tasks={tasks}
                      onSendMessage={handleSendMessage}
                      onMarkRead={handleMarkMessageRead}
                      onEmailClient={(biz, body, attachmentUrl) => {
                        setPendingGmailNotificationId(null);
                        setPendingGmailAction({
                          actionType: 'send_email',
                          to: biz.clientEmail,
                          subject: `Update for ${biz.name}`,
                          body: `${body}${attachmentUrl ? `\n\nLink: ${attachmentUrl}` : ''}`,
                          contextLabel: `Send message to ${biz.clientName} (${biz.clientEmail}) via Gmail.`,
                        });
                      }}
                    />
                  </Suspense>
                )}

                {businessTab === 'departments' && (
                  <Suspense fallback={<LoadingFallback label="Loading VA services..." />}>
                    <VaAssistantsHubView
                      businesses={businesses}
                      workItems={vaWorkItems}
                      lockedBusinessId={activeBusiness.id}
                      onSaveWorkItem={handleSaveVaWorkItem}
                      onUpdateStatus={handleUpdateVaWorkItemStatus}
                      onDeleteWorkItem={handleDeleteVaWorkItem}
                      onConvertToTask={(item) => {
                        setEditingTask(null);
                        setConvertingNeed(null);
                        setEmailTaskPrefill({
                          businessId: item.businessId,
                          title: sanitizeText(item.title, BLUEPRINT_LIMITS.titleMax),
                          details: sanitizeText(
                            `Tool: ${item.deliverableTool}${item.notes ? `\n\n${item.notes}` : ''}`,
                            BLUEPRINT_LIMITS.descriptionMax
                          ),
                        });
                        setTaskModalOpen(true);
                      }}
                      onNavigateTool={(section) => {
                        setSelectedBusinessId(activeBusiness.id);
                        setNavSection(section);
                      }}
                      onOpenWorkspaceTab={(tab) => setBusinessTab(tab)}
                    />
                  </Suspense>
                )}

                {businessTab === 'gmail' && (
                  <Suspense fallback={<LoadingFallback label="Loading Gmail inbox..." />}>
                    <GmailInboxView
                      key={`biz_gmail_${activeBusiness.id}_${gmailRefreshKey}`}
                      accessToken={gmailServiceToken}
                      tokenExpired={googleTokenExpired}
                      businesses={businesses}
                      scopedBusiness={activeBusiness}
                      onConnectGmail={async () => {
                        await handleConnectGoogleWorkspace('gmail');
                      }}
                      onTokenExpired={() => {
                        clearCachedAccessToken('gmail');
                        const remaining = getGrantedWorkspaceServices();
                        setGrantedServices(remaining);
                        if (remaining.length === 0) setGmailToken(null);
                        setGoogleTokenExpired(true);
                      }}
                      onRequestGmailAction={(action) => {
                        setPendingGmailNotificationId(null);
                        setPendingGmailAction(action);
                      }}
                      onCreateTaskFromEmail={(msg: GmailMessageSummary, bizId?: string) => {
                        setEditingTask(null);
                        setConvertingNeed(null);
                        setEmailTaskPrefill({
                          businessId: bizId || activeBusiness.id,
                          title: sanitizeText(msg.subject, BLUEPRINT_LIMITS.titleMax),
                          details: sanitizeText(
                            `From: ${msg.from}\n\n${msg.bodyText || msg.snippet}`,
                            BLUEPRINT_LIMITS.descriptionMax
                          ),
                        });
                        setTaskModalOpen(true);
                      }}
                      onCreateNeedFromEmail={(msg: GmailMessageSummary, bizId?: string) => {
                        setEmailNeedPrefill({
                          businessId: bizId || activeBusiness.id,
                          title: sanitizeText(msg.subject, BLUEPRINT_LIMITS.titleMax),
                          details: sanitizeText(
                            `From: ${msg.from}\n\n${msg.bodyText || msg.snippet}`,
                            BLUEPRINT_LIMITS.descriptionMax
                          ),
                        });
                        setNeedModalOpen(true);
                      }}
                    />
                  </Suspense>
                )}

                {businessTab === 'social' && (
                  <Suspense fallback={<LoadingFallback label="Loading social accounts..." />}>
                    <SocialAccountsView
                      accounts={socialAccounts}
                      businesses={businesses}
                      lockedBusinessId={activeBusiness.id}
                      onSaveAccount={handleSaveSocialAccount}
                      onUpdateStatus={handleUpdateSocialAccountStatus}
                      onDeleteAccount={handleDeleteSocialAccount}
                      onCreateContentTask={(acc) => {
                        setEditingTask(null);
                        setConvertingNeed(null);
                        setEmailTaskPrefill({
                          businessId: acc.businessId,
                          title: sanitizeText(
                            `${acc.platform} (${acc.handle}) Content & Management`,
                            BLUEPRINT_LIMITS.titleMax
                          ),
                          details: sanitizeText(
                            `Platform: ${acc.platform}\nHandle: ${acc.handle}${
                              acc.postingCadence ? `\nCadence: ${acc.postingCadence}` : ''
                            }${acc.contentPillars ? `\nPillars: ${acc.contentPillars}` : ''}`,
                            BLUEPRINT_LIMITS.descriptionMax
                          ),
                        });
                        setTaskModalOpen(true);
                      }}
                    />
                  </Suspense>
                )}

                {businessTab === 'ecommerce' && (
                  <Suspense fallback={<LoadingFallback label="Loading stores..." />}>
                    <EcommerceStoresView
                      businesses={businesses}
                      stores={ecommerceStores}
                      lockedBusinessId={activeBusiness.id}
                      onSaveStore={handleSaveEcommerceStore}
                      onDeleteStore={handleDeleteEcommerceStore}
                      onCreateStoreTask={(store) => {
                        setEditingTask(null);
                        setConvertingNeed(null);
                        setEmailTaskPrefill({
                          businessId: store.businessId,
                          title: sanitizeText(
                            `${store.platform === 'shopify' ? 'Shopify' : 'WooCommerce'}: ${store.storeName}`,
                            BLUEPRINT_LIMITS.titleMax
                          ),
                          details: sanitizeText(
                            `Store URL: ${store.storeUrl}${
                              store.lastSyncSummary
                                ? `\nLast Sync: ${store.lastSyncSummary}`
                                : ''
                            }${store.notes ? `\nNotes: ${store.notes}` : ''}`,
                            BLUEPRINT_LIMITS.descriptionMax
                          ),
                        });
                        setTaskModalOpen(true);
                      }}
                    />
                  </Suspense>
                )}

                {businessTab === 'docs' && (
                  <Suspense fallback={<LoadingFallback label="Loading Google Docs..." />}>
                    <GoogleDocsView
                      accessToken={docsServiceToken}
                      tokenExpired={googleTokenExpired}
                      businesses={businesses}
                      scopedBusiness={activeBusiness}
                      refreshKey={docsRefreshKey}
                      onConnectGoogle={async () => {
                        await handleConnectGoogleWorkspace('docs');
                      }}
                      onTokenExpired={() => {
                        clearCachedAccessToken('docs');
                        const remaining = getGrantedWorkspaceServices();
                        setGrantedServices(remaining);
                        if (remaining.length === 0) setGmailToken(null);
                        setGoogleTokenExpired(true);
                      }}
                      onRequestDocsAction={(action) => setPendingDocsAction(action)}
                      onCreateTaskFromDoc={(docItem: GoogleDocDetail, bizId?: string) => {
                        setEditingTask(null);
                        setConvertingNeed(null);
                        setEmailTaskPrefill({
                          businessId: bizId || activeBusiness.id,
                          title: sanitizeText(
                            `Review Doc: ${docItem.title}`,
                            BLUEPRINT_LIMITS.titleMax
                          ),
                          details: sanitizeText(
                            `Google Doc: ${docItem.webViewLink}\n\n${docItem.bodyText.slice(0, 1200)}`,
                            BLUEPRINT_LIMITS.descriptionMax
                          ),
                        });
                        setTaskModalOpen(true);
                      }}
                      onShareDocToClientPortal={handleSendMessage}
                    />
                  </Suspense>
                )}

                {businessTab === 'sheets' && (
                  <Suspense fallback={<LoadingFallback label="Loading Google Sheets..." />}>
                    <GoogleSheetsView
                      accessToken={sheetsServiceToken}
                      tokenExpired={googleTokenExpired}
                      businesses={businesses}
                      scopedBusiness={activeBusiness}
                      refreshKey={sheetsRefreshKey}
                      onConnectGoogle={async () => {
                        await handleConnectGoogleWorkspace('sheets');
                      }}
                      onTokenExpired={() => {
                        clearCachedAccessToken('sheets');
                        const remaining = getGrantedWorkspaceServices();
                        setGrantedServices(remaining);
                        if (remaining.length === 0) setGmailToken(null);
                        setGoogleTokenExpired(true);
                      }}
                      onRequestSheetsAction={(action) =>
                        setPendingSheetsAction(action)
                      }
                      onCreateTaskFromSheet={(
                        sheetItem: GoogleSheetDetail,
                        bizId?: string
                      ) => {
                        setEditingTask(null);
                        setConvertingNeed(null);
                        setEmailTaskPrefill({
                          businessId: bizId || activeBusiness.id,
                          title: sanitizeText(
                            `Review Sheet: ${sheetItem.title}`,
                            BLUEPRINT_LIMITS.titleMax
                          ),
                          details: sanitizeText(
                            `Google Sheet: ${sheetItem.webViewLink}\nTab: ${sheetItem.activeTabTitle || 'Overview'}`,
                            BLUEPRINT_LIMITS.descriptionMax
                          ),
                        });
                        setTaskModalOpen(true);
                      }}
                      onShareSheetToClientPortal={handleSendMessage}
                    />
                  </Suspense>
                )}

                {businessTab === 'access' && (
                  <Suspense fallback={<LoadingFallback label="Loading access checklist..." />}>
                    <AccessChecklistView
                      business={activeBusiness}
                      items={accessChecklistItems}
                      onSaveItem={handleSaveAccessChecklistItem}
                      onDeleteItem={handleDeleteAccessChecklistItem}
                    />
                  </Suspense>
                )}

                {businessTab === 'updates' && (
                  <NotificationsTable
                    notifications={scopedNotifications}
                    onInspect={(notif) => setPreviewNotification(notif)}
                  />
                )}
              </>
            )}

          {/* ALL TASKS SECTION */}
          {!dataLoading && businesses.length > 0 && navSection === 'tasks' && (
            <TaskWorkspaceTable
              tasks={scopedTasks}
              currentUserUid={user.uid}
              isSuperAdmin={isSuperAdmin}
              taskViewStyle={taskViewStyle}
              setTaskViewStyle={setTaskViewStyle}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              activeTimer={activeTimer}
              timerNowMs={timerNowMs}
              timerSavingId={timerSavingId}
              onStartTimer={handleStartTaskTimer}
              onStopTimer={() => handleStopTaskTimer(true)}
              onStatusChange={handleTaskStatusChange}
              onBulkStatusChange={handleBulkUpdateTaskStatus}
              onBulkDeleteTasks={handleBulkDeleteTasks}
              onDeliverTask={(task) => setDeliveringTask(task)}
              onEditTask={(task) => {
                setEditingTask(task);
                setTaskModalOpen(true);
              }}
              onNewTask={() => {
                setEditingTask(null);
                setConvertingNeed(null);
                setTaskModalOpen(true);
              }}
            />
          )}

          {/* ALL MILESTONES & TIMELINES SECTION */}
          {!dataLoading && businesses.length > 0 && navSection === 'milestones' && (
            <Suspense fallback={<LoadingFallback label="Loading timelines..." />}>
              <TimelineMilestones
                milestones={milestones}
                tasks={tasks}
                activeTimer={activeTimer}
                timerNowMs={timerNowMs}
                timerSavingId={timerSavingId}
                onStartTimer={handleStartTaskTimer}
                onStopTimer={() => handleStopTaskTimer(true)}
                onAddMilestone={() => {
                  setEditingMilestone(null);
                  setMilestoneModalOpen(true);
                }}
                onEditMilestone={(ms) => {
                  setEditingMilestone(ms);
                  setMilestoneModalOpen(true);
                }}
                onTaskStatusChange={handleTaskStatusChange}
                onEditTask={(task) => {
                  setEditingTask(task);
                  setTaskModalOpen(true);
                }}
              />
            </Suspense>
          )}

          {/* ALL CLIENT NEEDS SECTION */}
          {!dataLoading && businesses.length > 0 && navSection === 'needs' && (
            <NeedsWorkspaceList
              needs={needs}
              onAddNeed={() => setNeedModalOpen(true)}
              onConvertToTask={(need) => {
                setEditingTask(null);
                setConvertingNeed(need);
                setTaskModalOpen(true);
              }}
              onFulfill={handleFulfillNeed}
            />
          )}

          {/* MASTER CALENDAR SECTION */}
          {!dataLoading && navSection === 'calendar' && (
            <Suspense fallback={<LoadingFallback label="Loading calendar..." />}>
              <CalendarView
                mode="va"
                appointments={appointments}
                tasks={tasks}
                milestones={milestones}
                businesses={businesses}
                accessToken={calendarServiceToken}
                tokenExpired={googleTokenExpired}
                refreshKey={calendarRefreshKey}
                onConnectGoogle={async () => {
                  await handleConnectGoogleWorkspace('calendar');
                }}
                onTokenExpired={() => {
                  clearCachedAccessToken('calendar');
                  const remaining = getGrantedWorkspaceServices();
                  setGrantedServices(remaining);
                  if (remaining.length === 0) setGmailToken(null);
                  setGoogleTokenExpired(true);
                }}
                onRequestCalendarAction={(action) =>
                  setPendingCalendarAction(action)
                }
                onQuickCreateAppointment={
                  businesses.length > 0
                    ? (dateStr) => setCalendarQuickApptDate(dateStr)
                    : undefined
                }
                onQuickCreateTask={
                  businesses.length > 0
                    ? (dateStr) => {
                        setEditingTask(null);
                        setConvertingNeed(null);
                        setCalendarQuickTaskDate(dateStr);
                        setTaskModalOpen(true);
                      }
                    : undefined
                }
                onConfirmAppointment={(appt) =>
                  handleUpdateAppointment(appt, { status: 'Confirmed' })
                }
                onEditTask={(task) => {
                  setEditingTask(task);
                  setTaskModalOpen(true);
                }}
              />
            </Suspense>
          )}

          {/* APPOINTMENTS SECTION */}
          {!dataLoading && businesses.length > 0 && navSection === 'appointments' && (
            <Suspense fallback={<LoadingFallback label="Loading appointments..." />}>
              <AppointmentsView
                appointments={appointments}
                businesses={businesses}
                onCreateAppointment={handleCreateAppointment}
                onUpdateAppointment={handleUpdateAppointment}
                onDeleteAppointment={handleDeleteAppointment}
              />
            </Suspense>
          )}

          {/* SERVICES & PACKAGES SECTION */}
          {!dataLoading && navSection === 'services' && (
            <Suspense fallback={<LoadingFallback label="Loading services..." />}>
              <ServicesView
                services={services}
                userEmailByUid={userEmailByUid}
                onSeedDefaults={handleSeedDefaultServices}
                onSaveService={handleSaveService}
                onArchiveService={handleArchiveService}
                onDeleteService={handleDeleteService}
              />
            </Suspense>
          )}

          {/* PAYMENTS & SUBSCRIPTIONS SECTION */}
          {!dataLoading && businesses.length > 0 && navSection === 'payments' && (
            <Suspense fallback={<LoadingFallback label="Loading payments..." />}>
              <PaymentsView
                payments={payments}
                businesses={businesses}
                services={services}
                onCreatePayment={handleCreatePayment}
                onUpdatePaymentStatus={handleUpdatePaymentStatus}
              />
            </Suspense>
          )}

          {/* CLIENT MESSAGES & DELIVERABLES SECTION */}
          {!dataLoading && navSection === 'messages' && (
            <Suspense fallback={<LoadingFallback label="Loading messages..." />}>
              <ClientMessagesView
                mode="va"
                businesses={businesses}
                messages={messages}
                tasks={tasks}
                onSendMessage={handleSendMessage}
                onMarkRead={handleMarkMessageRead}
                onEmailClient={(biz, body, attachmentUrl) => {
                  setPendingGmailNotificationId(null);
                  setPendingGmailAction({
                    actionType: 'send_email',
                    to: biz.clientEmail,
                    subject: `Update for ${biz.name}`,
                    body: `${body}${attachmentUrl ? `\n\nLink: ${attachmentUrl}` : ''}`,
                    contextLabel: `Send message to ${biz.clientName} (${biz.clientEmail}) via Gmail.`,
                  });
                }}
              />
            </Suspense>
          )}

          {/* WHATSAPP MESSAGING HUB */}
          {!dataLoading && navSection === 'whatsapp' && (
            <Suspense fallback={<LoadingFallback label="Loading WhatsApp..." />}>
              <WhatsAppView
                businesses={businesses}
                tasks={tasks}
                appointments={appointments}
                payments={payments}
                userProfile={userProfile}
                vaDisplayName={user.displayName || 'Deskline Assistant'}
                selectedBusinessId={selectedBusinessId}
                onOpenMyContact={() => setMyContactModalOpen(true)}
                onUpdateBusinessWhatsapp={handleUpdateBusinessWhatsapp}
                onLogToClientMessages={handleSendMessage}
              />
            </Suspense>
          )}

          {/* METRICOOL CLIENT MANAGEMENT HUB */}
          {!dataLoading && navSection === 'metricool' && (
            <Suspense fallback={<LoadingFallback label="Loading Metricool..." />}>
              <MetricoolView
                businesses={businesses}
                socialAccounts={socialAccounts}
                tasks={tasks}
                payments={payments}
                selectedBusinessId={selectedBusinessId}
                todayStr={todayStr}
                onUpdateBusinessMetricool={handleUpdateBusinessMetricool}
                onOpenBusinessWorkspace={(bizId) => {
                  setSelectedBusinessId(bizId);
                  setNavSection('business');
                  setBusinessTab('tasks');
                }}
                onOpenSocialAccounts={(bizId) => {
                  if (bizId) {
                    setSelectedBusinessId(bizId);
                    setNavSection('business');
                    setBusinessTab('social');
                  } else {
                    setSelectedBusinessId(null);
                    setNavSection('social');
                  }
                }}
                onEditClient={(biz) => setEditingClientDetails(biz)}
                onCreateSocialTask={(bizId) => {
                  setEditingTask(null);
                  setConvertingNeed(null);
                  setEmailTaskPrefill({
                    businessId: bizId,
                    title: 'Metricool Social Content & Analytics Update',
                    details:
                      'Review Metricool planner schedule, engagement trends, and monthly report.',
                  });
                  setTaskModalOpen(true);
                }}
                onOpenWhatsapp={(bizId) => {
                  setSelectedBusinessId(bizId);
                  setNavSection('whatsapp');
                }}
                onDrillDownTaskStatus={(bizId, status) => {
                  setStatusFilter(status);
                  if (bizId !== 'all') {
                    setSelectedBusinessId(bizId);
                    setNavSection('business');
                    setBusinessTab('tasks');
                  } else {
                    setSelectedBusinessId(null);
                    setNavSection('tasks');
                  }
                }}
              />
            </Suspense>
          )}

          {/* SOCIAL MEDIA ACCOUNTS HUB (ALL PLATFORMS) */}
          {!dataLoading && navSection === 'social' && (
            <Suspense fallback={<LoadingFallback label="Loading social accounts..." />}>
              <SocialAccountsView
                accounts={socialAccounts}
                businesses={businesses}
                onSaveAccount={handleSaveSocialAccount}
                onUpdateStatus={handleUpdateSocialAccountStatus}
                onDeleteAccount={handleDeleteSocialAccount}
                onOpenBusinessWorkspace={(bizId) => {
                  setSelectedBusinessId(bizId);
                  setNavSection('business');
                  setBusinessTab('social');
                }}
                onCreateContentTask={(acc) => {
                  setEditingTask(null);
                  setConvertingNeed(null);
                  setEmailTaskPrefill({
                    businessId: acc.businessId,
                    title: sanitizeText(
                      `${acc.platform} (${acc.handle}) Content & Management`,
                      BLUEPRINT_LIMITS.titleMax
                    ),
                    details: sanitizeText(
                      `Platform: ${acc.platform}\nHandle: ${acc.handle}${
                        acc.postingCadence ? `\nCadence: ${acc.postingCadence}` : ''
                      }${acc.contentPillars ? `\nPillars: ${acc.contentPillars}` : ''}`,
                      BLUEPRINT_LIMITS.descriptionMax
                    ),
                  });
                  setTaskModalOpen(true);
                }}
              />
            </Suspense>
          )}

          {/* VA SPECIALIST DEPARTMENTS HUB */}
          {!dataLoading && navSection === 'va_assistants' && (
            <Suspense fallback={<LoadingFallback label="Loading VA services..." />}>
              <VaAssistantsHubView
                businesses={businesses}
                workItems={vaWorkItems}
                selectedSpecialty={selectedVaDepartment}
                onSelectSpecialty={setSelectedVaDepartment}
                onSaveWorkItem={handleSaveVaWorkItem}
                onUpdateStatus={handleUpdateVaWorkItemStatus}
                onDeleteWorkItem={handleDeleteVaWorkItem}
                onConvertToTask={(item) => {
                  setEditingTask(null);
                  setConvertingNeed(null);
                  setEmailTaskPrefill({
                    businessId: item.businessId,
                    title: sanitizeText(item.title, BLUEPRINT_LIMITS.titleMax),
                    details: sanitizeText(
                      `Tool: ${item.deliverableTool}${item.notes ? `\n\n${item.notes}` : ''}`,
                      BLUEPRINT_LIMITS.descriptionMax
                    ),
                  });
                  setTaskModalOpen(true);
                }}
                onNavigateTool={(section, bizId) => {
                  if (bizId) setSelectedBusinessId(bizId);
                  setNavSection(section);
                }}
              />
            </Suspense>
          )}

          {/* WOOCOMMERCE & SHOPIFY STORES HUB */}
          {!dataLoading && navSection === 'ecommerce' && (
            <Suspense fallback={<LoadingFallback label="Loading stores..." />}>
              <EcommerceStoresView
                businesses={businesses}
                stores={ecommerceStores}
                onSaveStore={handleSaveEcommerceStore}
                onDeleteStore={handleDeleteEcommerceStore}
                onCreateStoreTask={(store) => {
                  setEditingTask(null);
                  setConvertingNeed(null);
                  setEmailTaskPrefill({
                    businessId: store.businessId,
                    title: sanitizeText(
                      `${store.platform === 'shopify' ? 'Shopify' : 'WooCommerce'}: ${store.storeName}`,
                      BLUEPRINT_LIMITS.titleMax
                    ),
                    details: sanitizeText(
                      `Store URL: ${store.storeUrl}${
                        store.lastSyncSummary ? `\nLast Sync: ${store.lastSyncSummary}` : ''
                      }${store.notes ? `\nNotes: ${store.notes}` : ''}`,
                      BLUEPRINT_LIMITS.descriptionMax
                    ),
                  });
                  setTaskModalOpen(true);
                }}
              />
            </Suspense>
          )}

          {/* GOOGLE DOCS CLIENT DOCUMENTS HUB */}
          {!dataLoading && navSection === 'docs' && (
            <Suspense fallback={<LoadingFallback label="Loading Google Docs..." />}>
              <GoogleDocsView
                accessToken={docsServiceToken}
                tokenExpired={googleTokenExpired}
                businesses={businesses}
                refreshKey={docsRefreshKey}
                onConnectGoogle={async () => {
                  await handleConnectGoogleWorkspace('docs');
                }}
                onTokenExpired={() => {
                  clearCachedAccessToken('docs');
                  const remaining = getGrantedWorkspaceServices();
                  setGrantedServices(remaining);
                  if (remaining.length === 0) setGmailToken(null);
                  setGoogleTokenExpired(true);
                }}
                onRequestDocsAction={(action) => setPendingDocsAction(action)}
                onCreateTaskFromDoc={(docItem: GoogleDocDetail, bizId?: string) => {
                  setEditingTask(null);
                  setConvertingNeed(null);
                  setEmailTaskPrefill({
                    businessId: bizId || businesses[0]?.id,
                    title: sanitizeText(
                      `Review Doc: ${docItem.title}`,
                      BLUEPRINT_LIMITS.titleMax
                    ),
                    details: sanitizeText(
                      `Google Doc: ${docItem.webViewLink}\n\n${docItem.bodyText.slice(0, 1200)}`,
                      BLUEPRINT_LIMITS.descriptionMax
                    ),
                  });
                  setTaskModalOpen(true);
                }}
                onShareDocToClientPortal={handleSendMessage}
              />
            </Suspense>
          )}

          {/* GOOGLE SHEETS CLIENT TRACKERS HUB */}
          {!dataLoading && navSection === 'sheets' && (
            <Suspense fallback={<LoadingFallback label="Loading Google Sheets..." />}>
              <GoogleSheetsView
                accessToken={sheetsServiceToken}
                tokenExpired={googleTokenExpired}
                businesses={businesses}
                refreshKey={sheetsRefreshKey}
                onConnectGoogle={async () => {
                  await handleConnectGoogleWorkspace('sheets');
                }}
                onTokenExpired={() => {
                  clearCachedAccessToken('sheets');
                  const remaining = getGrantedWorkspaceServices();
                  setGrantedServices(remaining);
                  if (remaining.length === 0) setGmailToken(null);
                  setGoogleTokenExpired(true);
                }}
                onRequestSheetsAction={(action) => setPendingSheetsAction(action)}
                onCreateTaskFromSheet={(
                  sheetItem: GoogleSheetDetail,
                  bizId?: string
                ) => {
                  setEditingTask(null);
                  setConvertingNeed(null);
                  setEmailTaskPrefill({
                    businessId: bizId || businesses[0]?.id,
                    title: sanitizeText(
                      `Review Sheet: ${sheetItem.title}`,
                      BLUEPRINT_LIMITS.titleMax
                    ),
                    details: sanitizeText(
                      `Google Sheet: ${sheetItem.webViewLink}\nTab: ${sheetItem.activeTabTitle || 'Overview'}`,
                      BLUEPRINT_LIMITS.descriptionMax
                    ),
                  });
                  setTaskModalOpen(true);
                }}
                onShareSheetToClientPortal={handleSendMessage}
              />
            </Suspense>
          )}

          {/* GMAIL INBOX SECTION */}
          {!dataLoading && navSection === 'gmail' && (
            <Suspense fallback={<LoadingFallback label="Loading Gmail inbox..." />}>
              <GmailInboxView
                key={`all_gmail_${gmailRefreshKey}`}
                accessToken={gmailServiceToken}
                tokenExpired={googleTokenExpired}
                businesses={businesses}
                onConnectGmail={async () => {
                  await handleConnectGoogleWorkspace('gmail');
                }}
                onTokenExpired={() => {
                  clearCachedAccessToken('gmail');
                  const remaining = getGrantedWorkspaceServices();
                  setGrantedServices(remaining);
                  if (remaining.length === 0) setGmailToken(null);
                  setGoogleTokenExpired(true);
                }}
                onRequestGmailAction={(action) => {
                  setPendingGmailNotificationId(null);
                  setPendingGmailAction(action);
                }}
                onCreateTaskFromEmail={(msg: GmailMessageSummary, bizId?: string) => {
                  setEditingTask(null);
                  setConvertingNeed(null);
                  setEmailTaskPrefill({
                    businessId: bizId || businesses[0]?.id,
                    title: sanitizeText(msg.subject, BLUEPRINT_LIMITS.titleMax),
                    details: sanitizeText(
                      `From: ${msg.from}\n\n${msg.bodyText || msg.snippet}`,
                      BLUEPRINT_LIMITS.descriptionMax
                    ),
                  });
                  setTaskModalOpen(true);
                }}
                onCreateNeedFromEmail={(msg: GmailMessageSummary, bizId?: string) => {
                  setEmailNeedPrefill({
                    businessId: bizId || businesses[0]?.id,
                    title: sanitizeText(msg.subject, BLUEPRINT_LIMITS.titleMax),
                    details: sanitizeText(
                      `From: ${msg.from}\n\n${msg.bodyText || msg.snippet}`,
                      BLUEPRINT_LIMITS.descriptionMax
                    ),
                  });
                  setNeedModalOpen(true);
                }}
              />
            </Suspense>
          )}

          {/* NOTIFICATIONS LOG SECTION */}
          {!dataLoading && businesses.length > 0 && navSection === 'notifications' && (
            <NotificationsTable
              notifications={notifications}
              onInspect={(notif) => setPreviewNotification(notif)}
            />
          )}

          {/* AUTOMATION RULES SECTION */}
          {!dataLoading && navSection === 'automation' && (
            <Suspense fallback={<LoadingFallback label="Loading automation rules..." />}>
              <AutomationSettingsView
                ownerId={user.uid}
                userDisplayName={user.displayName || 'Deskline Operations'}
                settings={automationSettings}
                onSave={handleSaveAutomationSettings}
              />
            </Suspense>
          )}

          {/* CLIENT BACKUPS SECTION */}
          {!dataLoading && navSection === 'backups' && (
            <Suspense fallback={<LoadingFallback label="Loading backups..." />}>
              <ClientBackupsView
                backups={clientBackups}
                onRestoreBackup={handleRestoreClientBackup}
                onDownloadBackup={handleDownloadClientBackup}
                onDeleteBackup={handleDeleteClientBackup}
              />
            </Suspense>
          )}

          {/* SUPER ADMIN CONSOLE SECTION */}
          {!dataLoading && isSuperAdmin && navSection === 'super_admin' && (
            <Suspense fallback={<LoadingFallback label="Loading Super Admin console..." />}>
              <SuperAdminView
                currentUserUid={user.uid}
                currentUserEmail={user.email || ''}
                users={platformUsers}
                adminRoles={platformAdmins}
                businesses={businesses}
                tasks={tasks}
                payments={payments}
                onToggleUserRolePreference={handleToggleUserRolePreference}
                onSetAdminRole={handleSetAdminRole}
                onOpenBusiness={(biz) => {
                  setSelectedBusinessId(biz.id);
                  setNavSection('business');
                  setBusinessTab('tasks');
                }}
                onEditBusiness={(biz) => setEditingClientDetails(biz)}
                onOpenPortal={(biz) => {
                  setPreviewBusinessId(biz.id);
                  setWorkspaceMode('client_portal');
                }}
                onDeleteBusiness={handleDeleteBusiness}
              />
            </Suspense>
          )}
        </main>
      </div>

      {/* Phone Bottom Navigation Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed bottom-0 inset-x-0 z-30 md:hidden bg-[#0F213B]/95 backdrop-blur-sm border-t border-[#1A3152] grid grid-cols-4 h-14 px-1"
      >
        <button
          type="button"
          onClick={() => {
            setNavSection('overview');
            setSelectedBusinessId(null);
            setMobileNavOpen(false);
          }}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            navSection === 'overview'
              ? 'text-blue-300'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <LayoutDashboard className="w-4 h-4 shrink-0" />
          <span>Overview</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setNavSection('tasks');
            setSelectedBusinessId(null);
            setMobileNavOpen(false);
          }}
          className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            navSection === 'tasks'
              ? 'text-blue-300'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <div className="relative">
            <ClipboardList className="w-4 h-4 shrink-0" />
            {openTasks.length > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-blue-600 text-white text-[9px] font-mono tabular-nums flex items-center justify-center">
                {openTasks.length}
              </span>
            )}
          </div>
          <span>Tasks</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setNavSection('messages');
            setSelectedBusinessId(null);
            setMobileNavOpen(false);
          }}
          className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            navSection === 'messages'
              ? 'text-blue-300'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <div className="relative">
            <MessageSquare className="w-4 h-4 shrink-0" />
            {unreadClientMessagesCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-blue-500 text-white text-[9px] font-mono tabular-nums flex items-center justify-center">
                {unreadClientMessagesCount}
              </span>
            )}
          </div>
          <span>Messages</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setNavSection('va_assistants');
            setSelectedVaDepartment('all');
            setSelectedBusinessId(null);
            setMobileNavOpen(false);
          }}
          className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            navSection === 'va_assistants'
              ? 'text-blue-300'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <Briefcase className="w-4 h-4 shrink-0" />
          <span>VA Services</span>
        </button>
      </nav>

      {/* Overview Floating Action Button: Quick Add Task */}
      {!dataLoading &&
        businesses.length > 0 &&
        navSection === 'overview' &&
        mostRecentActiveBusiness && (
          <button
            type="button"
            onClick={() => setQuickTaskModalOpen(true)}
            className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-30 inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-full shadow-lg shadow-blue-900/25 transition-all hover:scale-[1.02] focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-slate-950"
            title={`Quick Add Task to ${mostRecentActiveBusiness.name}`}
            aria-label="Quick Add Task"
          >
            <Plus className="w-4 h-4" />
            <span>Quick Add Task</span>
          </button>
        )}

      {/* Modals */}
      <Suspense fallback={<LoadingFallback variant="modal" label="Loading dialog..." />}>
        {businessModalOpen && (
          <BusinessModal
            initial={editingBusiness}
            services={services}
            defaultVaWhatsapp={userProfile?.phone ?? ''}
            onClose={() => {
              setBusinessModalOpen(false);
              setEditingBusiness(null);
            }}
            onSave={handleSaveBusiness}
            onDelete={editingBusiness ? handleDeleteBusiness : undefined}
          />
        )}

        {editingClientDetails && (
          <EditClientModal
            business={editingClientDetails}
            services={services}
            defaultVaWhatsapp={userProfile?.phone ?? ''}
            onClose={() => setEditingClientDetails(null)}
            onSave={handleUpdateClientDetails}
            onDelete={handleDeleteBusiness}
          />
        )}

        {myContactModalOpen && (
          <MyContactModal
            profile={userProfile}
            fallbackName={user.displayName || user.email?.split('@')[0] || 'Assistant'}
            fallbackEmail={user.email || ''}
            fallbackPhotoUrl={user.photoURL || '/src/assets/images/avatar_va_lead_1795875778467.jpg'}
            onClose={() => setMyContactModalOpen(false)}
            onSave={handleSaveMyContact}
          />
        )}

        {clientRegModalOpen && (
          <ClientRegistrationModal
            defaultClientName={user.displayName || ''}
            clientEmail={user.email || ''}
            services={registrationServices}
            onClose={() => setClientRegModalOpen(false)}
            onRegister={handleClientSelfRegister}
          />
        )}

        {taskModalOpen && businesses.length > 0 && (
          <TaskModal
            businesses={businesses}
            milestones={milestones}
            defaultBusinessId={emailTaskPrefill?.businessId ?? activeBusiness?.id}
            initial={editingTask}
            prefillFromNeed={convertingNeed}
            prefillTitle={emailTaskPrefill?.title}
            prefillDetails={emailTaskPrefill?.details}
            prefillDueDate={calendarQuickTaskDate ?? undefined}
            onClose={() => {
              setTaskModalOpen(false);
              setEditingTask(null);
              setConvertingNeed(null);
              setEmailTaskPrefill(null);
              setCalendarQuickTaskDate(null);
            }}
            onSave={handleSaveTask}
            onDelete={editingTask ? handleDeleteTask : undefined}
          />
        )}

        {quickTaskModalOpen && mostRecentActiveBusiness && (
          <QuickAddTaskModal
            businesses={businesses}
            defaultBusiness={mostRecentActiveBusiness}
            defaultDueDate={todayStr}
            onClose={() => setQuickTaskModalOpen(false)}
            onSave={handleQuickCreateTask}
          />
        )}

        {calendarQuickApptDate && businesses.length > 0 && (
          <AppointmentModal
            businesses={businesses}
            defaultBusinessId={activeBusiness?.id}
            defaultDate={calendarQuickApptDate}
            onClose={() => setCalendarQuickApptDate(null)}
            onSave={handleCreateAppointment}
          />
        )}

        {deliveringTask && (
          <DeliverWorkModal
            task={deliveringTask}
            business={businesses.find((b) => b.id === deliveringTask.businessId)}
            gmailConnected={Boolean(gmailServiceToken)}
            onClose={() => setDeliveringTask(null)}
            onDeliver={handleDeliverTaskWork}
          />
        )}

        {milestoneModalOpen && businesses.length > 0 && (
          <MilestoneModal
            businesses={businesses}
            defaultBusinessId={activeBusiness?.id}
            initial={editingMilestone}
            onClose={() => {
              setMilestoneModalOpen(false);
              setEditingMilestone(null);
            }}
            onSave={handleSaveMilestone}
            onDelete={editingMilestone ? handleDeleteMilestone : undefined}
          />
        )}

        {needModalOpen && businesses.length > 0 && (
          <NeedModal
            businesses={businesses}
            defaultBusinessId={emailNeedPrefill?.businessId ?? activeBusiness?.id}
            prefillTitle={emailNeedPrefill?.title}
            prefillDetails={emailNeedPrefill?.details}
            onClose={() => {
              setNeedModalOpen(false);
              setEmailNeedPrefill(null);
            }}
            onSave={handleSaveNeed}
          />
        )}

        {previewNotification && (
          <NotificationPreviewModal
            notification={previewNotification}
            onSendViaGmail={(notif) => promptGmailForNotification(notif)}
            onClose={() => setPreviewNotification(null)}
          />
        )}

        {pendingGmailAction && (
          <GmailConfirmModal
            action={pendingGmailAction}
            onClose={() => {
              setPendingGmailAction(null);
              setPendingGmailNotificationId(null);
            }}
            onConfirm={handleConfirmGmailAction}
          />
        )}

        {pendingCalendarAction && (
          <CalendarConfirmModal
            action={pendingCalendarAction}
            onClose={() => setPendingCalendarAction(null)}
            onConfirm={handleConfirmCalendarAction}
          />
        )}

        {pendingDocsAction && (
          <DocsConfirmModal
            action={pendingDocsAction}
            onClose={() => setPendingDocsAction(null)}
            onConfirm={handleConfirmDocsAction}
          />
        )}

        {pendingSheetsAction && (
          <SheetsConfirmModal
            action={pendingSheetsAction}
            onClose={() => setPendingSheetsAction(null)}
            onConfirm={handleConfirmSheetsAction}
          />
        )}
      </Suspense>

      {clearClientsConfirmOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-md w-full p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Clear All Clients?
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    This will permanently remove {ownerBusinesses.length}{' '}
                    {ownerBusinesses.length === 1 ? 'client business' : 'client businesses'}.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={clearingClients}
                onClick={() => setClearClientsConfirmOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="mt-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              All client businesses and their associated tasks, milestones, requests, appointments, messages, payments, notifications, and time logs will be removed from your active workspace. Automatic recovery backups will be saved in <span className="font-semibold text-slate-900 dark:text-slate-100">Backups</span> first, and your service packages and automation settings will stay intact.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={clearingClients}
                onClick={() => setClearClientsConfirmOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={clearingClients}
                onClick={handleClearAllClients}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {clearingClients ? 'Clearing Clients...' : 'Yes, Clear All Clients'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toastMessage && (
        <div
          className={`fixed right-5 z-50 bg-slate-900 dark:bg-slate-800 border border-slate-800 dark:border-slate-700 text-white text-xs font-medium px-4 py-3 rounded-md shadow-lg max-w-sm ${
            navSection === 'overview' && businesses.length > 0
              ? 'bottom-20'
              : 'bottom-5'
          }`}
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

function TaskWorkspaceTable({
  tasks,
  currentUserUid,
  isSuperAdmin = false,
  taskViewStyle,
  setTaskViewStyle,
  statusFilter,
  setStatusFilter,
  searchQuery,
  setSearchQuery,
  activeTimer = null,
  timerNowMs = 0,
  timerSavingId = null,
  onStartTimer,
  onStopTimer,
  onStatusChange,
  onBulkStatusChange,
  onBulkDeleteTasks,
  onDeliverTask,
  onEditTask,
  onNewTask,
}: {
  tasks: Task[];
  currentUserUid: string;
  isSuperAdmin?: boolean;
  taskViewStyle: 'list' | 'board';
  setTaskViewStyle: (v: 'list' | 'board') => void;
  statusFilter: 'All' | TaskStatus;
  setStatusFilter: (v: 'All' | TaskStatus) => void;
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  activeTimer?: ActiveTaskTimer | null;
  timerNowMs?: number;
  timerSavingId?: string | null;
  onStartTimer?: (task: Task) => void;
  onStopTimer?: () => void;
  onStatusChange: (task: Task, status: TaskStatus) => void;
  onBulkStatusChange: (tasks: Task[], status: TaskStatus) => Promise<void>;
  onBulkDeleteTasks: (tasks: Task[]) => Promise<void>;
  onDeliverTask: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onNewTask: () => void;
}) {
  const columns: TaskStatus[] = [
    'To Do',
    'In Progress',
    'Awaiting Feedback',
    'Completed',
  ];

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<TaskStatus>('Completed');
  const [bulkConfirmDelete, setBulkConfirmDelete] = useState(false);
  const [bulkWorking, setBulkWorking] = useState(false);

  const selectableTasks = useMemo(
    () => tasks.filter((t) => isSuperAdmin || t.ownerId === currentUserUid),
    [tasks, currentUserUid, isSuperAdmin]
  );

  const selectedVisibleTasks = useMemo(
    () => selectableTasks.filter((t) => selectedIds.includes(t.id)),
    [selectableTasks, selectedIds]
  );

  const selectedIdSet = useMemo(
    () => new Set(selectedVisibleTasks.map((t) => t.id)),
    [selectedVisibleTasks]
  );

  const allSelected =
    selectableTasks.length > 0 &&
    selectedVisibleTasks.length === selectableTasks.length;
  const someSelected =
    selectedVisibleTasks.length > 0 && !allSelected;

  const toggleSelectAll = () => {
    setBulkConfirmDelete(false);
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(selectableTasks.map((t) => t.id));
    }
  };

  const toggleSelectOne = (taskId: string) => {
    setBulkConfirmDelete(false);
    setSelectedIds((prev) =>
      prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId]
    );
  };

  const handleApplyBulkStatus = async () => {
    if (selectedVisibleTasks.length === 0 || bulkWorking) return;
    setBulkWorking(true);
    try {
      await onBulkStatusChange(selectedVisibleTasks, bulkStatus);
      setSelectedIds([]);
      setBulkConfirmDelete(false);
    } finally {
      setBulkWorking(false);
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (selectedVisibleTasks.length === 0 || bulkWorking) return;
    setBulkWorking(true);
    try {
      await onBulkDeleteTasks(selectedVisibleTasks);
      setSelectedIds([]);
      setBulkConfirmDelete(false);
    } finally {
      setBulkWorking(false);
    }
  };

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
      <div className="px-4 sm:px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks or clients..."
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-md w-full bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg flex-wrap">
            {(['All', 'To Do', 'In Progress', 'Awaiting Feedback', 'Completed'] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                    statusFilter === st
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {st === 'All' ? 'All' : formatTaskStatusLabel(st)}
                </button>
              )
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setTaskViewStyle('list')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                taskViewStyle === 'list'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              List
            </button>
            <button
              type="button"
              onClick={() => setTaskViewStyle('board')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                taskViewStyle === 'board'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Board
            </button>
          </div>
        </div>
      </div>

      {/* Bulk Action Bar (List view when tasks are selected) */}
      {taskViewStyle === 'list' && selectedVisibleTasks.length > 0 && (
        <div className="px-4 sm:px-5 py-3 border-b border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-xs font-semibold text-blue-800 dark:text-blue-200 font-mono tabular-nums">
              {selectedVisibleTasks.length} selected
            </span>
            <button
              type="button"
              disabled={bulkWorking}
              onClick={() => {
                setSelectedIds([]);
                setBulkConfirmDelete(false);
              }}
              className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white underline"
            >
              Clear selection
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={bulkStatus}
              disabled={bulkWorking}
              onChange={(e) => setBulkStatus(e.target.value as TaskStatus)}
              aria-label="Bulk status target"
              className="text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="To Do">To do</option>
              <option value="In Progress">In progress</option>
              <option value="Awaiting Feedback">Waiting</option>
              <option value="Completed">Completed</option>
            </select>
            <button
              type="button"
              disabled={bulkWorking}
              onClick={handleApplyBulkStatus}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md whitespace-nowrap transition-colors disabled:opacity-50"
            >
              {bulkWorking ? 'Updating...' : 'Update Status'}
            </button>

            {bulkConfirmDelete ? (
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  disabled={bulkWorking}
                  onClick={handleConfirmBulkDelete}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md whitespace-nowrap transition-colors disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Confirm Delete ({selectedVisibleTasks.length})
                </button>
                <button
                  type="button"
                  disabled={bulkWorking}
                  onClick={() => setBulkConfirmDelete(false)}
                  className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={bulkWorking}
                onClick={() => setBulkConfirmDelete(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-red-700 dark:text-red-400 bg-white dark:bg-slate-800 border border-red-200 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-md whitespace-nowrap transition-colors disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Selected
              </button>
            )}
          </div>
        </div>
      )}

      {tasks.length === 0 ? (
        <div className="p-10 text-center">
          <Briefcase className="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
            No Matching Tasks
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Create a task or adjust your status filter to see items here.
          </p>
          <button
            type="button"
            onClick={onNewTask}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md"
          >
            <Plus className="w-3.5 h-3.5" />
            New Task
          </button>
        </div>
      ) : taskViewStyle === 'list' ? (
        <>
          {/* Mobile Task Cards (No horizontal scroll) */}
          <div className="md:hidden divide-y divide-slate-200 dark:divide-slate-800">
            {selectableTasks.length > 0 && (
              <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = someSelected;
                    }}
                    onChange={toggleSelectAll}
                    className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-600"
                  />
                  <span>Select all ({selectableTasks.length})</span>
                </label>
              </div>
            )}
            {tasks.map((task) => {
              const isOwned = isSuperAdmin || task.ownerId === currentUserUid;
              const isSelected = selectedIdSet.has(task.id);
              return (
                <div
                  key={task.id}
                  className={`p-4 space-y-3 transition-colors ${
                    isSelected ? 'bg-blue-50/50 dark:bg-blue-950/20' : ''
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {isOwned && (
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectOne(task.id)}
                        aria-label={`Select task ${task.title}`}
                        className="mt-1 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-600 shrink-0"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onEditTask(task)}
                        className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 text-left"
                      >
                        {task.title}
                      </button>
                      <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                        <span>{task.businessName}</span>
                        <span aria-hidden="true">·</span>
                        <PriorityText priority={task.priority} />
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {task.dueDate || 'TBD'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {task.loggedHours}/{task.estimatedHours}h
                        </span>
                      </div>
                    </div>
                  </div>
                  {task.milestoneTitle && (
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Milestone: {task.milestoneTitle}
                    </div>
                  )}
                  {task.clientFeedback && (
                    <div className="text-xs text-amber-700 dark:text-amber-400">
                      Client feedback: {task.clientFeedback}
                    </div>
                  )}
                  <div className="flex items-center gap-2 flex-wrap">
                    <select
                      value={task.status}
                      onChange={(e) =>
                        onStatusChange(task, e.target.value as TaskStatus)
                      }
                      aria-label={`Status for ${task.title}`}
                      className="flex-1 min-w-0 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="To Do">To do</option>
                      <option value="In Progress">In progress</option>
                      <option value="Awaiting Feedback">Waiting</option>
                      <option value="Completed">Completed</option>
                    </select>
                    {task.status !== 'Archive' && onStartTimer && onStopTimer && (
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
                    {task.status !== 'Archive' && (
                      <button
                        type="button"
                        onClick={() => onDeliverTask(task)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-md whitespace-nowrap shrink-0"
                      >
                        <PackageCheck className="w-3.5 h-3.5" />
                        Deliver
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Task Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 pl-5 pr-2 w-10">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      disabled={selectableTasks.length === 0}
                      ref={(el) => {
                        if (el) el.indeterminate = someSelected;
                      }}
                      onChange={toggleSelectAll}
                      aria-label="Select all tasks"
                      className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-600 disabled:opacity-40"
                    />
                  </th>
                  <th className="py-3 px-4">Task</th>
                  <th className="py-3 px-4">Business</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4 text-right">Due Date</th>
                  <th className="py-3 px-4 text-right">Hours</th>
                  <th className="py-3 px-5 text-right">Deliver</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {tasks.map((task) => {
                  const isOwned = isSuperAdmin || task.ownerId === currentUserUid;
                  const isSelected = selectedIdSet.has(task.id);
                  return (
                    <tr
                      key={task.id}
                      className={`transition-colors ${
                        isSelected
                          ? 'bg-blue-50/50 dark:bg-blue-950/20'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="py-3 pl-5 pr-2 align-top">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          disabled={!isOwned}
                          onChange={() => toggleSelectOne(task.id)}
                          aria-label={`Select task ${task.title}`}
                          className="mt-1 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-600 disabled:opacity-30"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => onEditTask(task)}
                          className="font-medium text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 text-left"
                        >
                          {task.title}
                        </button>
                        {task.milestoneTitle && (
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Milestone: {task.milestoneTitle}
                          </div>
                        )}
                        {task.clientFeedback && (
                          <div className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">
                            Client feedback: {task.clientFeedback}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {task.businessName}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={task.status}
                          onChange={(e) =>
                            onStatusChange(task, e.target.value as TaskStatus)
                          }
                          aria-label={`Status for ${task.title}`}
                          className="text-xs font-medium border border-slate-200 dark:border-slate-700 rounded px-2 py-1 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        >
                          <option value="To Do">To do</option>
                          <option value="In Progress">In progress</option>
                          <option value="Awaiting Feedback">Waiting</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <PriorityText priority={task.priority} />
                      </td>
                      <td className="py-3 px-4 text-right text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {task.dueDate || 'TBD'}
                      </td>
                      <td className="py-3 px-4 text-right text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          <span>
                            {task.loggedHours}/{task.estimatedHours}h
                          </span>
                          {task.status !== 'Archive' && onStartTimer && onStopTimer && (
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
                        </div>
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        {task.status !== 'Archive' && (
                          <button
                            type="button"
                            onClick={() => onDeliverTask(task)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-md"
                          >
                            <PackageCheck className="w-3.5 h-3.5" />
                            Deliver
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 bg-slate-50/70 dark:bg-slate-950/50">
          {columns.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col);
            return (
              <div key={col} className="space-y-3">
                <div className="flex items-center justify-between px-1 pb-2 border-b border-slate-200 dark:border-slate-800">
                  <TaskStatusLabel status={col} />
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {colTasks.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {colTasks.map((task) => (
                    <div
                      key={task.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-md p-3.5 space-y-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                    >
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {task.businessName}
                      </div>
                      <button
                        type="button"
                        onClick={() => onEditTask(task)}
                        className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 text-left leading-snug block"
                      >
                        {task.title}
                      </button>
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
                        <PriorityText priority={task.priority} />
                        <span className="font-mono tabular-nums">
                          {task.dueDate || 'TBD'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <select
                          value={task.status}
                          onChange={(e) =>
                            onStatusChange(task, e.target.value as TaskStatus)
                          }
                          aria-label={`Move ${task.title}`}
                          className="flex-1 min-w-0 text-xs border border-slate-200 dark:border-slate-700 rounded px-2 py-1.5 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                        >
                          <option value="To Do">To do</option>
                          <option value="In Progress">In progress</option>
                          <option value="Awaiting Feedback">Waiting</option>
                          <option value="Completed">Completed</option>
                        </select>
                        {task.status !== 'Archive' && onStartTimer && onStopTimer && (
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
                        {task.status !== 'Archive' && (
                          <button
                            type="button"
                            onClick={() => onDeliverTask(task)}
                            title="Deliver work to client"
                            aria-label={`Deliver ${task.title}`}
                            className="p-1.5 text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded border border-blue-200 dark:border-blue-900/60 shrink-0"
                          >
                            <PackageCheck className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function NeedsWorkspaceList({
  needs,
  onAddNeed,
  onConvertToTask,
  onFulfill,
}: {
  needs: ClientNeed[];
  onAddNeed: () => void;
  onConvertToTask: (need: ClientNeed) => void;
  onFulfill: (need: ClientNeed) => void;
}) {
  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
      <div className="px-4 sm:px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Client Needs, Intake Requests &amp; SOP Assets
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Track everything your clients need and convert incoming requests into scheduled tasks
          </p>
        </div>
        <button
          type="button"
          onClick={onAddNeed}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          Log Client Need
        </button>
      </div>

      {needs.length === 0 ? (
        <div className="p-10 text-center">
          <Inbox className="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
            No Client Needs Logged
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Items submitted by clients from their Shared Portal or logged by you will appear here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {needs.map((need) => (
            <div
              key={need.id}
              className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {need.businessName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{need.needType}</span>
                  <span aria-hidden="true">·</span>
                  <NeedUrgencyText urgency={need.urgency} />
                  <span aria-hidden="true">·</span>
                  <span>
                    {need.submittedBy === 'client' ? 'From Client Portal' : 'VA Logged'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Status: {need.status}</span>
                </div>
                <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {need.title}
                </h3>
                {need.details && (
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    {need.details}
                  </p>
                )}
              </div>

              {need.status === 'Open' && (
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <button
                    type="button"
                    onClick={() => onConvertToTask(need)}
                    className="px-3 py-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-md transition-colors whitespace-nowrap"
                  >
                    Convert to Task
                  </button>
                  <button
                    type="button"
                    onClick={() => onFulfill(need)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap"
                  >
                    Mark Fulfilled
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function NotificationsTable({
  notifications,
  onInspect,
}: {
  notifications: StatusNotification[];
  onInspect: (notif: StatusNotification) => void;
}) {
  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
      <div className="px-4 sm:px-5 py-4 border-b border-slate-200 dark:border-slate-800">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Automated Notification &amp; Email Dispatch Log ({notifications.length})
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Every status change to In progress, Waiting, or Completed is logged and sent to the client
        </p>
      </div>

      {notifications.length === 0 ? (
        <div className="p-10 text-center">
          <Bell className="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto" />
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            No status notifications triggered yet.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Notification Cards */}
          <div className="md:hidden divide-y divide-slate-200 dark:divide-slate-800">
            {notifications.map((notif) => (
              <div key={notif.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {notif.subject}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 break-all">
                      {notif.businessName} · To {notif.clientEmail}
                    </div>
                  </div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">
                    {notif.clientRead ? 'Read' : 'Unread'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="text-xs text-slate-700 dark:text-slate-300">
                    {formatTaskStatusLabel(notif.previousStatus)} →{' '}
                    {formatTaskStatusLabel(notif.newStatus)} ·{' '}
                    <DeliveryChannelText mode={notif.deliveryMode} />
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspect(notif)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
                  >
                    Inspect
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Notification Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-5">Subject / Task</th>
                  <th className="py-3 px-4">Business</th>
                  <th className="py-3 px-4">Transition</th>
                  <th className="py-3 px-4">Channel</th>
                  <th className="py-3 px-4">Client Read</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {notifications.map((notif) => (
                  <tr
                    key={notif.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-5">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {notif.subject}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        To {notif.clientEmail}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {notif.businessName}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {formatTaskStatusLabel(notif.previousStatus)} →{' '}
                      {formatTaskStatusLabel(notif.newStatus)}
                    </td>
                    <td className="py-3 px-4">
                      <DeliveryChannelText mode={notif.deliveryMode} />
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {notif.clientRead ? 'Read' : 'Unread'}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => onInspect(notif)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

function ClientRegistrationModal({
  defaultClientName,
  clientEmail,
  services,
  onClose,
  onRegister,
}: {
  defaultClientName: string;
  clientEmail: string;
  services: ServicePackage[];
  onClose: () => void;
  onRegister: (data: {
    businessName: string;
    clientName: string;
    industry: string;
    selectedServiceId: string;
    billingCurrency: CurrencyCode;
    summaryNotes: string;
  }) => Promise<void>;
}) {
  const pkgChoices =
    services.length > 0
      ? services.map((s) => ({
          id: s.id,
          name: s.name,
          tier: s.tier,
          description: s.description,
          features: s.features,
          priceUsd: s.priceUsd,
          priceKes: s.priceKes,
          billingCycle: s.billingCycle,
          includedHoursMonthly: s.includedHoursMonthly,
          isPopular: s.isPopular ?? s.tier === 'Standard',
        }))
      : DEFAULT_SERVICE_PACKAGES.map((p) => ({
          id: p.tier,
          name: p.name,
          tier: p.tier,
          description: p.description,
          features: p.features,
          priceUsd: p.priceUsd,
          priceKes: p.priceKes,
          billingCycle: p.billingCycle,
          includedHoursMonthly: p.includedHoursMonthly,
          isPopular: p.isPopular,
        }));

  const [businessName, setBusinessName] = useState('');
  const [clientName, setClientName] = useState(defaultClientName || 'Client Owner');
  const [industry, setIndustry] = useState('');
  const [billingCurrency, setBillingCurrency] = useState<CurrencyCode>('KES');
  const [selectedServiceId, setSelectedServiceId] = useState(
    pkgChoices.find((p) => p.isPopular)?.id ?? pkgChoices[0]?.id ?? ''
  );
  const [summaryNotes, setSummaryNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const inputClass =
    'w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim() || saving) return;
    setSaving(true);
    try {
      await onRegister({
        businessName,
        clientName,
        industry,
        selectedServiceId,
        billingCurrency,
        summaryNotes,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/75 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Client Registration &amp; Service Selection
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Register your business ({clientEmail}) and pick a service package to launch your private portal.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Your Business Name
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g., Savannah Roasters Ltd"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Your Full Name
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Amara Ochieng"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Industry (Optional)
              </label>
              <input
                type="text"
                maxLength={80}
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="Retail, Consulting, Logistics..."
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Billing Currency
              </label>
              <select
                value={billingCurrency}
                onChange={(e) => setBillingCurrency(e.target.value as CurrencyCode)}
                className={inputClass}
              >
                <option value="KES">KES (M-Pesa)</option>
                <option value="USD">USD (Card / Bank Transfer)</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Choose a Service Package
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {pkgChoices.map((pkg) => {
                const selected = selectedServiceId === pkg.id;
                const price = billingCurrency === 'USD' ? pkg.priceUsd : pkg.priceKes;
                const featureLines = pkg.features
                  .split('\n')
                  .map((l) => l.trim())
                  .filter(Boolean);
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setSelectedServiceId(pkg.id)}
                    className={`p-3.5 rounded-lg border text-left transition-colors flex flex-col gap-2 ${
                      selected
                        ? 'border-blue-700 dark:border-blue-500 bg-blue-50/50 dark:bg-blue-950/40'
                        : pkg.isPopular
                          ? 'border-blue-600/70 dark:border-blue-500/70 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 flex-wrap">
                      <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {pkg.name}
                      </div>
                      {pkg.isPopular && (
                        <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-blue-600 text-white rounded">
                          Most popular
                        </span>
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-mono tabular-nums text-blue-700 dark:text-blue-400 font-semibold">
                        {formatCurrencyAmount(price, billingCurrency)} /{' '}
                        {pkg.billingCycle === 'monthly'
                          ? 'month'
                          : formatBillingCycleLabel(pkg.billingCycle)}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {pkg.includedHoursMonthly} included hours / month
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">
                      {pkg.description}
                    </p>
                    {featureLines.length > 0 && (
                      <ul className="space-y-1 text-[10px] text-slate-600 dark:text-slate-300">
                        {featureLines.map((line, i) => (
                          <li key={i} className="flex items-start gap-1">
                            <CheckCircle2 className="w-3 h-3 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              What do you need help with first?
            </label>
            <textarea
              rows={2}
              maxLength={2000}
              value={summaryNotes}
              onChange={(e) => setSummaryNotes(e.target.value)}
              placeholder="Email triage, calendar scheduling, customer support..."
              className={inputClass}
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md disabled:opacity-50"
            >
              {saving ? 'Creating Portal...' : 'Complete Registration'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
