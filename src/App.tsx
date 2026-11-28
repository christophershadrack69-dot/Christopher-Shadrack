import { signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Bell,
  Briefcase,
  Building2,
  CalendarRange,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  Eye,
  Inbox,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Plus,
  Search,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AutomationSettingsView } from './components/AutomationSettingsView';
import { Avatar } from './components/Avatar';
import { ClientPortalView } from './components/ClientPortalView';
import {
  GmailConfirmModal,
  type PendingGmailAction,
} from './components/GmailConfirmModal';
import { GmailInboxView } from './components/GmailInboxView';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import {
  BusinessModal,
  MilestoneModal,
  NeedModal,
  NotificationPreviewModal,
  TaskModal,
} from './components/Modals';
import {
  BusinessStatusText,
  DeliveryChannelText,
  NeedUrgencyText,
  PriorityText,
  TaskStatusLabel,
} from './components/StatusViews';
import { TimelineMilestones } from './components/TimelineMilestones';
import {
  auth,
  clearCachedAccessToken,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogleWorkspace,
  subscribeAuthState,
} from './lib/firebase';
import {
  createGmailDraft,
  GmailAuthExpiredError,
  sendGmailMessage,
  trashGmailMessage,
  type GmailMessageSummary,
} from './lib/gmail';
import {
  isNotifiableStatus,
  shouldTriggerAutomatedNotification,
  triggerTaskStatusNotification,
} from './lib/notifications';
import { seedSampleWorkspace } from './lib/seedData';
import {
  BLUEPRINT_LIMITS,
  clampNumber,
  normalizeEmail,
  sanitizeText,
  type AutomationRuleSettings,
  type Business,
  type BusinessStatus,
  type ClientNeed,
  type Milestone,
  type MilestoneStatus,
  type NavSection,
  type NeedType,
  type NeedUrgency,
  type StatusNotification,
  type Task,
  type TaskPriority,
  type TaskStatus,
  type WorkspaceMode,
} from './types';

function mergeById<T extends { id: string }>(a: T[], b: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of a) map.set(item.id, item);
  for (const item of b) map.set(item.id, item);
  return Array.from(map.values());
}

function getTimestampMillis(ts?: { toMillis?: () => number }): number {
  return ts && typeof ts.toMillis === 'function' ? ts.toMillis() : 0;
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [gmailToken, setGmailToken] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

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
  const [automationSettings, setAutomationSettings] =
    useState<AutomationRuleSettings | null>(null);
  const [dataLoading, setDataLoading] = useState(true);

  // Navigation & UI state
  const [navSection, setNavSection] = useState<NavSection>('overview');
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null);
  const [businessTab, setBusinessTab] = useState<
    'tasks' | 'timeline' | 'needs' | 'gmail' | 'updates'
  >('tasks');
  const [taskViewStyle, setTaskViewStyle] = useState<'list' | 'board'>('list');
  const [statusFilter, setStatusFilter] = useState<'All' | TaskStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('va');
  const [previewBusinessId, setPreviewBusinessId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Modals & notifications
  const [businessModalOpen, setBusinessModalOpen] = useState(false);
  const [editingBusiness, setEditingBusiness] = useState<Business | null>(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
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
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  // Auth listener & user profile sync
  useEffect(() => {
    const unsub = subscribeAuthState(async (nextUser, nextToken) => {
      setUser(nextUser);
      setGmailToken(nextToken);
      setAuthReady(true);

      if (nextUser && nextUser.email) {
        const userRef = doc(db, 'users', nextUser.uid);
        const profilePayload = {
          uid: nextUser.uid,
          displayName: sanitizeText(
            nextUser.displayName || nextUser.email.split('@')[0] || 'User',
            BLUEPRINT_LIMITS.nameMax
          ),
          email: normalizeEmail(nextUser.email),
          photoUrl: sanitizeText(nextUser.photoURL || '', BLUEPRINT_LIMITS.urlMax),
          rolePreference: 'va' as const,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        try {
          await setDoc(userRef, profilePayload, { merge: true });
        } catch {
          // If doc exists with createdAt immutable rule, update mutable fields only
          try {
            await updateDoc(userRef, {
              displayName: profilePayload.displayName,
              photoUrl: profilePayload.photoUrl,
              updatedAt: serverTimestamp(),
            });
          } catch (updateErr) {
            handleFirestoreError(
              updateErr,
              OperationType.UPDATE,
              `users/${nextUser.uid}`
            );
          }
        }
      }
    });
    return () => unsub();
  }, []);

  // Real-time Firestore listeners (only active when signed in)
  useEffect(() => {
    if (!authReady || !user || !user.email) {
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    const uid = user.uid;
    const email = normalizeEmail(user.email);

    const unsubs: (() => void)[] = [];

    // Owner subscriptions
    unsubs.push(
      onSnapshot(
        query(collection(db, 'businesses'), where('ownerId', '==', uid)),
        (snap) => {
          setOwnerBusinesses(snap.docs.map((d) => d.data() as Business));
          setDataLoading(false);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'businesses')
      )
    );
    unsubs.push(
      onSnapshot(
        query(collection(db, 'tasks'), where('ownerId', '==', uid)),
        (snap) => setOwnerTasks(snap.docs.map((d) => d.data() as Task)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'tasks')
      )
    );
    unsubs.push(
      onSnapshot(
        query(collection(db, 'milestones'), where('ownerId', '==', uid)),
        (snap) => setOwnerMilestones(snap.docs.map((d) => d.data() as Milestone)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'milestones')
      )
    );
    unsubs.push(
      onSnapshot(
        query(collection(db, 'needs'), where('ownerId', '==', uid)),
        (snap) => setOwnerNeeds(snap.docs.map((d) => d.data() as ClientNeed)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'needs')
      )
    );
    unsubs.push(
      onSnapshot(
        query(collection(db, 'notifications'), where('ownerId', '==', uid)),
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

    // Client shared access subscriptions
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

    return () => {
      for (const unsub of unsubs) unsub();
    };
  }, [authReady, user]);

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

  // Detect ?portal=<businessId> share link or client-only signed-in user
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const portalId = params.get('portal');
    if (portalId && businesses.some((b) => b.id === portalId)) {
      setPreviewBusinessId(portalId);
      setWorkspaceMode('client_portal');
      return;
    }

    if (
      !dataLoading &&
      ownerBusinesses.length === 0 &&
      clientBusinesses.length > 0
    ) {
      setPreviewBusinessId(clientBusinesses[0].id);
      setWorkspaceMode('client_portal');
    }
  }, [businesses, ownerBusinesses.length, clientBusinesses, dataLoading]);

  const activeBusiness = useMemo(
    () => businesses.find((b) => b.id === selectedBusinessId) ?? null,
    [businesses, selectedBusinessId]
  );

  const portalBusiness = useMemo(
    () => businesses.find((b) => b.id === previewBusinessId) ?? null,
    [businesses, previewBusinessId]
  );

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      const res = await signInWithGoogleWorkspace();
      setGmailToken(res.accessToken);
      if (res.accessToken) {
        showToast('Google & Gmail connected');
      }
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to complete Google sign-in.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    clearCachedAccessToken();
    setGmailToken(null);
    setSelectedBusinessId(null);
    setPreviewBusinessId(null);
    setWorkspaceMode('va');
    setNavSection('overview');
  };

  const handleConfirmGmailAction = async (finalAction: PendingGmailAction) => {
    let token = gmailToken;
    if (!token) {
      const res = await signInWithGoogleWorkspace();
      token = res.accessToken;
      setGmailToken(token);
    }
    if (!token) {
      showToast('Please connect your Google account to use Gmail.');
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
        clearCachedAccessToken();
        setGmailToken(null);
      }
      showToast(err instanceof Error ? err.message : 'Gmail action failed.');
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
    if (!ms || ms.ownerId !== user?.uid) return;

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
      task.ownerId === user.uid &&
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
      if (!result.emailDispatched && gmailToken) {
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
    retainerHoursMonthly: number;
    hoursLoggedMonthly: number;
    status: BusinessStatus;
    summaryNotes: string;
    autoNotifyOnProgress: boolean;
    autoNotifyOnFeedback: boolean;
    autoNotifyOnCompleted: boolean;
  }) => {
    if (!user) return;
    const cleanEmail = normalizeEmail(data.clientEmail);
    const cleanName = sanitizeText(data.name, BLUEPRINT_LIMITS.nameMax);

    if (editingBusiness) {
      const path = `businesses/${editingBusiness.id}`;
      try {
        await updateDoc(doc(db, 'businesses', editingBusiness.id), {
          name: cleanName,
          industry: sanitizeText(data.industry, BLUEPRINT_LIMITS.industryMax),
          clientName: sanitizeText(data.clientName, BLUEPRINT_LIMITS.nameMax),
          clientEmail: cleanEmail,
          retainerHoursMonthly: clampNumber(data.retainerHoursMonthly, 0, 10000),
          hoursLoggedMonthly: clampNumber(data.hoursLoggedMonthly, 0, 10000),
          status: data.status,
          summaryNotes: sanitizeText(data.summaryNotes, BLUEPRINT_LIMITS.notesMax),
          autoNotifyOnProgress: data.autoNotifyOnProgress,
          autoNotifyOnFeedback: data.autoNotifyOnFeedback,
          autoNotifyOnCompleted: data.autoNotifyOnCompleted,
          updatedAt: serverTimestamp(),
        });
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
          retainerHoursMonthly: clampNumber(data.retainerHoursMonthly, 0, 10000),
          hoursLoggedMonthly: clampNumber(data.hoursLoggedMonthly, 0, 10000),
          status: data.status,
          summaryNotes: sanitizeText(data.summaryNotes, BLUEPRINT_LIMITS.notesMax),
          autoNotifyOnProgress: data.autoNotifyOnProgress,
          autoNotifyOnFeedback: data.autoNotifyOnFeedback,
          autoNotifyOnCompleted: data.autoNotifyOnCompleted,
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

  const handleDeleteBusiness = async (biz: Business) => {
    const path = `businesses/${biz.id}`;
    try {
      await deleteDoc(doc(db, 'businesses', biz.id));
      if (selectedBusinessId === biz.id) {
        setSelectedBusinessId(null);
        setNavSection('overview');
      }
      showToast(`Deleted ${biz.name}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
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
        ownerId: user.uid,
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
        if (!result.emailDispatched && gmailToken) {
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
          ownerId: user.uid,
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
        submittedBy: biz.ownerId === user.uid ? 'va' : 'client',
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

  // Auth loading state
  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-sm text-slate-600">Connecting to Deskline workspace...</div>
      </div>
    );
  }

  // Sign-In Gate
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
        <header className="bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
            <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
              Deskline
            </span>
            <div className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
              <span className="whitespace-nowrap">Multi-Business Console</span>
              <span className="whitespace-nowrap">Shared Client Portals</span>
              <span className="whitespace-nowrap">Project Timelines</span>
              <span className="whitespace-nowrap">Automated Notifications</span>
            </div>
            <GoogleSignInButton
              onClick={handleGoogleSignIn}
              disabled={signingIn}
              label={signingIn ? 'Signing in...' : 'Sign in with Google'}
            />
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-tight text-balance">
              One operations workspace for every client business you run.
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              Manage tasks, retainer hours, recurring client needs, Gmail conversations, and project milestones in real time. Each client gets a private shared dashboard that updates automatically—and sends status updates whenever you move work forward.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <GoogleSignInButton
                onClick={handleGoogleSignIn}
                disabled={signingIn}
                label={signingIn ? 'Connecting Account...' : 'Sign in with Google'}
              />
            </div>
            {authError && (
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-4 py-2.5">
                {authError}
              </p>
            )}
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
              <Avatar
                src="/src/assets/images/avatar_va_lead_1795875778467.jpg"
                name="Deskline VA"
                size="lg"
              />
              <div>
                <div className="text-sm font-semibold text-slate-900">
                  Real-Time VA & Client Sync
                </div>
                <div className="text-xs text-slate-500">
                  Role-isolated Firestore workspace
                </div>
              </div>
            </div>
            <div className="space-y-3 text-sm text-slate-700">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" />
                <span>
                  Track tasks, retainer hours, SOP links, and client requests across businesses
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" />
                <span>
                  Automated status updates & email dispatches on In Progress, Awaiting Feedback, and Completed
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" />
                <span>
                  Private client portals with live project timelines that advance automatically as tasks complete
                </span>
              </div>
            </div>
          </div>
        </main>

        <footer className="border-t border-slate-200 bg-white">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between text-xs text-slate-500">
            <span>Deskline Operations Workspace</span>
            <span>Real-time Firebase Synchronization</span>
          </div>
        </footer>
      </div>
    );
  }

  // Private Client Portal Mode (either client signed in or VA previewing)
  if (workspaceMode === 'client_portal' && portalBusiness) {
    const isPreviewMode = portalBusiness.ownerId === user.uid;
    return (
      <>
        <ClientPortalView
          business={portalBusiness}
          tasks={tasks}
          milestones={milestones}
          needs={needs}
          notifications={notifications}
          isPreviewMode={isPreviewMode}
          onExitPreview={
            isPreviewMode
              ? () => {
                  setWorkspaceMode('va');
                  setPreviewBusinessId(null);
                  window.history.replaceState({}, '', window.location.pathname);
                }
              : undefined
          }
          onSubmitClientNeed={handleSubmitClientNeedFromPortal}
          onSubmitTaskFeedback={handleClientFeedbackSubmit}
          onMarkNotificationRead={handleMarkNotificationRead}
          onInspectNotification={(notif) => setPreviewNotification(notif)}
        />
        {previewNotification && (
          <NotificationPreviewModal
            notification={previewNotification}
            onClose={() => setPreviewNotification(null)}
          />
        )}
        {toastMessage && (
          <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-md shadow-lg max-w-sm">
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

  const totalInProgress = tasks.filter((t) => t.status === 'In Progress').length;
  const totalAwaitingFeedback = tasks.filter(
    (t) => t.status === 'Awaiting Feedback'
  ).length;
  const totalHoursLogged = businesses.reduce(
    (sum, b) => sum + (b.hoursLoggedMonthly || 0),
    0
  );
  const totalRetainerCapacity = businesses.reduce(
    (sum, b) => sum + (b.retainerHoursMonthly || 0),
    0
  );
  const openNeedsCount = needs.filter((n) => n.status === 'Open').length;

  const breadcrumbLabel =
    navSection === 'overview'
      ? 'Overview'
      : navSection === 'business' && activeBusiness
        ? activeBusiness.name
        : navSection === 'tasks'
          ? 'All Tasks'
          : navSection === 'milestones'
            ? 'Project Timelines'
            : navSection === 'needs'
              ? 'Client Needs'
              : navSection === 'gmail'
                ? 'Gmail Inbox'
                : navSection === 'notifications'
                  ? 'Status Notifications'
                  : 'Automation Rules';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Left Sidebar (260px) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-[260px] bg-white border-r border-slate-200 flex flex-col justify-between transition-transform lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
              Deskline
            </span>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="lg:hidden p-1 text-slate-500 hover:text-slate-900"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 space-y-1 overflow-y-auto flex-1">
            <button
              type="button"
              onClick={() => {
                setNavSection('overview');
                setSelectedBusinessId(null);
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                navSection === 'overview'
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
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
              className={`w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                navSection === 'tasks'
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <ClipboardList className="w-4 h-4 shrink-0" />
                <span>All Tasks</span>
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {tasks.filter((t) => t.status !== 'Completed').length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setNavSection('milestones');
                setSelectedBusinessId(null);
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                navSection === 'milestones'
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <CalendarRange className="w-4 h-4 shrink-0" />
                <span>Timelines</span>
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {milestones.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setNavSection('needs');
                setSelectedBusinessId(null);
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                navSection === 'needs'
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Inbox className="w-4 h-4 shrink-0" />
                <span>Client Needs</span>
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {openNeedsCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setNavSection('gmail');
                setSelectedBusinessId(null);
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                navSection === 'gmail'
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 shrink-0" />
                <span>Gmail Inbox</span>
              </span>
              <span className="text-xs text-slate-500">
                {gmailToken ? 'Linked' : 'Connect'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setNavSection('notifications');
                setSelectedBusinessId(null);
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                navSection === 'notifications'
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Bell className="w-4 h-4 shrink-0" />
                <span>Notifications</span>
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {notifications.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setNavSection('automation');
                setSelectedBusinessId(null);
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                navSection === 'automation'
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span>Automation Rules</span>
            </button>

            {/* Client Businesses Directory */}
            <div className="pt-5 mt-4 border-t border-slate-200">
              <div className="px-3 mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  Client Businesses
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEditingBusiness(null);
                    setBusinessModalOpen(true);
                  }}
                  className="p-1 text-slate-500 hover:text-blue-700 rounded hover:bg-slate-100 transition-colors"
                  aria-label="Add Business"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {businesses.length === 0 ? (
                <div className="px-3 py-2 text-xs text-slate-500">
                  No businesses added yet.
                </div>
              ) : (
                <div className="space-y-1">
                  {businesses.map((biz) => {
                    const activeCount = tasks.filter(
                      (t) => t.businessId === biz.id && t.status !== 'Completed'
                    ).length;
                    const isSelected =
                      navSection === 'business' && selectedBusinessId === biz.id;
                    return (
                      <button
                        key={biz.id}
                        type="button"
                        onClick={() => {
                          setSelectedBusinessId(biz.id);
                          setNavSection('business');
                          setBusinessTab('tasks');
                          setMobileNavOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-sm rounded-md transition-colors ${
                          isSelected
                            ? 'bg-blue-50 text-blue-800 font-semibold'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <Avatar src={biz.avatarUrl} name={biz.name} size="sm" />
                          <span className="truncate">{biz.name}</span>
                        </span>
                        <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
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

        <div className="p-3 border-t border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar
              src={user.photoURL || '/src/assets/images/avatar_va_lead_1795875778467.jpg'}
              name={user.displayName || user.email || 'VA'}
              size="sm"
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 truncate">
                {user.displayName || 'Assistant'}
              </div>
              <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100 shrink-0"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
          <div className="px-6 py-3.5 flex items-center justify-between gap-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded border border-slate-200"
                aria-label="Open navigation"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="text-sm text-slate-500 truncate">
                <span>Deskline</span>
                <span className="mx-2 text-slate-300">/</span>
                <span className="font-semibold text-slate-900">{breadcrumbLabel}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {businesses.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const target = activeBusiness ?? businesses[0];
                    setPreviewBusinessId(target.id);
                    setWorkspaceMode('client_portal');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Client Portal View
                </button>
              )}
              {businesses.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditingTask(null);
                    setConvertingNeed(null);
                    setTaskModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  New Task
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setEditingBusiness(null);
                    setBusinessModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Business
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="p-6 max-w-7xl w-full mx-auto space-y-6">
          {/* Loading Skeleton */}
          {dataLoading && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-24 bg-white border border-slate-200 rounded-lg animate-pulse"
                  />
                ))}
              </div>
              <div className="h-64 bg-white border border-slate-200 rounded-lg animate-pulse" />
            </div>
          )}

          {/* Empty First-Time State */}
          {!dataLoading && businesses.length === 0 && (
            <div className="bg-white border border-slate-200 rounded-lg p-12 text-center max-w-2xl mx-auto mt-8">
              <Building2 className="w-10 h-10 text-slate-400 mx-auto" />
              <h2 className="mt-4 text-lg font-semibold text-slate-900">
                Set Up Your Client Operations Workspace
              </h2>
              <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                Add your first client business to track deliverables, client requests, project milestones, and automated status updates—or load 3 realistic client workspaces to explore immediately.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setEditingBusiness(null);
                    setBusinessModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  Add First Business
                </button>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={async () => {
                    setSeeding(true);
                    try {
                      await seedSampleWorkspace(user.uid);
                      showToast('Loaded 3 sample client businesses');
                    } finally {
                      setSeeding(false);
                    }
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4 text-blue-700" />
                  {seeding ? 'Loading Sample Data...' : 'Load Sample Workspace'}
                </button>
              </div>
            </div>
          )}

          {/* OVERVIEW SECTION */}
          {!dataLoading && businesses.length > 0 && navSection === 'overview' && (
            <>
              <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-lg p-5">
                  <div className="text-xs font-medium text-slate-500">
                    Managed Businesses
                  </div>
                  <div className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
                    {businesses.length}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    Shared client portals active
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-lg p-5">
                  <div className="text-xs font-medium text-slate-500">In Progress</div>
                  <div className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
                    {totalInProgress}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    Active tasks across accounts
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-lg p-5">
                  <div className="text-xs font-medium text-slate-500">
                    Awaiting Feedback
                  </div>
                  <div className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
                    {totalAwaitingFeedback}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    Deliverables in client review
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-lg p-5">
                  <div className="text-xs font-medium text-slate-500">
                    Monthly Retainer Hours
                  </div>
                  <div className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
                    {totalHoursLogged} / {totalRetainerCapacity}h
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    Logged across active retainers
                  </div>
                </div>
              </section>

              {/* Client Businesses Directory Grid */}
              <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Client Businesses & Shared Portals
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Open a business workspace or share its private real-time dashboard URL
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBusiness(null);
                      setBusinessModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Business
                  </button>
                </div>

                <div className="divide-y divide-slate-200">
                  {businesses.map((biz) => {
                    const bizTasks = tasks.filter((t) => t.businessId === biz.id);
                    const openCount = bizTasks.filter(
                      (t) => t.status !== 'Completed'
                    ).length;
                    const doneCount = bizTasks.filter(
                      (t) => t.status === 'Completed'
                    ).length;
                    const openNeeds = needs.filter(
                      (n) => n.businessId === biz.id && n.status === 'Open'
                    ).length;

                    return (
                      <div
                        key={biz.id}
                        className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <Avatar src={biz.avatarUrl} name={biz.name} size="lg" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedBusinessId(biz.id);
                                  setNavSection('business');
                                  setBusinessTab('tasks');
                                }}
                                className="text-sm font-semibold text-slate-900 hover:text-blue-700 text-left"
                              >
                                {biz.name}
                              </button>
                              <span className="text-slate-300" aria-hidden="true">
                                ·
                              </span>
                              <BusinessStatusText status={biz.status} />
                            </div>
                            <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                              <span>{biz.clientName}</span>
                              <span aria-hidden="true">·</span>
                              <span>{biz.clientEmail}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {biz.hoursLoggedMonthly}/{biz.retainerHoursMonthly}h retainer
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-6 shrink-0 flex-wrap">
                          <div className="flex items-center gap-4 text-xs text-slate-600 font-mono tabular-nums">
                            <span>{openCount} open tasks</span>
                            <span>{doneCount} done</span>
                            <span>{openNeeds} needs</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => copyPortalLink(biz)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md whitespace-nowrap"
                            >
                              {copiedId === biz.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  Share Link
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setPreviewBusinessId(biz.id);
                                setWorkspaceMode('client_portal');
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md whitespace-nowrap"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Client View
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedBusinessId(biz.id);
                                setNavSection('business');
                                setBusinessTab('tasks');
                              }}
                              className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md whitespace-nowrap"
                            >
                              Manage
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Priority Tasks + Recent Automated Status Updates */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900">
                        Active Task Queue
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Changing status to In Progress, Awaiting Feedback, or Completed automatically notifies the client
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNavSection('tasks')}
                      className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
                    >
                      View All
                    </button>
                  </div>
                  <div className="divide-y divide-slate-200">
                    {tasks
                      .filter((t) => t.status !== 'Completed')
                      .slice(0, 6)
                      .map((task) => (
                        <div
                          key={task.id}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                        >
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTask(task);
                                setTaskModalOpen(true);
                              }}
                              className="text-sm font-semibold text-slate-900 hover:text-blue-700 text-left truncate block max-w-full"
                            >
                              {task.title}
                            </button>
                            <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                              <span>{task.businessName}</span>
                              <span aria-hidden="true">·</span>
                              <PriorityText priority={task.priority} />
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                Due {task.dueDate || 'TBD'}
                              </span>
                            </div>
                          </div>
                          <select
                            value={task.status}
                            onChange={(e) =>
                              handleTaskStatusChange(task, e.target.value as TaskStatus)
                            }
                            aria-label={`Change status for ${task.title}`}
                            className="text-xs font-medium border border-slate-200 rounded-md px-2.5 py-1.5 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600 shrink-0"
                          >
                            <option value="To Do">To Do</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Awaiting Feedback">Awaiting Feedback</option>
                            <option value="Completed">Completed</option>
                          </select>
                        </div>
                      ))}
                    {tasks.filter((t) => t.status !== 'Completed').length === 0 && (
                      <div className="p-8 text-center text-sm text-slate-500">
                        All tasks are completed. Create a new task to get started.
                      </div>
                    )}
                  </div>
                </section>

                <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900">
                        Recent Client Updates
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Automated status emails & portal dispatches
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNavSection('notifications')}
                      className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
                    >
                      Full Log
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500">
                      Move any task to In Progress, Awaiting Feedback, or Completed to trigger your first automated client update.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-200">
                      {notifications.slice(0, 5).map((notif) => (
                        <div
                          key={notif.id}
                          className="p-4 hover:bg-slate-50 transition-colors cursor-pointer"
                          onClick={() => setPreviewNotification(notif)}
                        >
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                            <DeliveryChannelText mode={notif.deliveryMode} />
                            <span>{notif.newStatus}</span>
                          </div>
                          <div className="mt-1 text-sm font-medium text-slate-900 truncate">
                            {notif.subject}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500 truncate">
                            To {notif.clientEmail}
                          </div>
                        </div>
                      ))}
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
                <section className="bg-white border border-slate-200 rounded-lg p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                    <div className="flex items-start gap-4 min-w-0">
                      <Avatar
                        src={activeBusiness.avatarUrl}
                        name={activeBusiness.name}
                        size="lg"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h1 className="text-xl font-bold text-slate-900">
                            {activeBusiness.name}
                          </h1>
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <BusinessStatusText status={activeBusiness.status} />
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                          <span>{activeBusiness.industry || 'Operations Client'}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {activeBusiness.clientName} ({activeBusiness.clientEmail})
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {activeBusiness.hoursLoggedMonthly} /{' '}
                            {activeBusiness.retainerHoursMonthly}h retainer
                          </span>
                        </div>
                        {activeBusiness.summaryNotes && (
                          <p className="mt-2.5 text-sm text-slate-600 max-w-2xl">
                            {activeBusiness.summaryNotes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap shrink-0">
                      <button
                        type="button"
                        onClick={() => copyPortalLink(activeBusiness)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md whitespace-nowrap"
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
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md whitespace-nowrap"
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
                        className="px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md whitespace-nowrap"
                      >
                        Edit Business
                      </button>
                    </div>
                  </div>

                  {/* Business Sub-Navigation */}
                  <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-between gap-4 flex-wrap">
                    <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
                      {(
                        [
                          { id: 'tasks', label: 'Tasks & Progress' },
                          { id: 'timeline', label: 'Timeline & Milestones' },
                          { id: 'needs', label: 'Client Needs' },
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
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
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
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          New Milestone
                        </button>
                      )}
                      {businessTab === 'needs' && (
                        <button
                          type="button"
                          onClick={() => setNeedModalOpen(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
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
                    taskViewStyle={taskViewStyle}
                    setTaskViewStyle={setTaskViewStyle}
                    statusFilter={statusFilter}
                    setStatusFilter={setStatusFilter}
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                    onStatusChange={handleTaskStatusChange}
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
                  <TimelineMilestones
                    milestones={scopedMilestones}
                    tasks={tasks}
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

                {businessTab === 'gmail' && (
                  <GmailInboxView
                    key={`biz_gmail_${activeBusiness.id}_${gmailRefreshKey}`}
                    accessToken={gmailToken}
                    businesses={businesses}
                    scopedBusiness={activeBusiness}
                    onConnectGmail={handleGoogleSignIn}
                    onTokenExpired={() => {
                      clearCachedAccessToken();
                      setGmailToken(null);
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
              taskViewStyle={taskViewStyle}
              setTaskViewStyle={setTaskViewStyle}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              onStatusChange={handleTaskStatusChange}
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
            <TimelineMilestones
              milestones={milestones}
              tasks={tasks}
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

          {/* GMAIL INBOX SECTION */}
          {!dataLoading && navSection === 'gmail' && (
            <GmailInboxView
              key={`all_gmail_${gmailRefreshKey}`}
              accessToken={gmailToken}
              businesses={businesses}
              onConnectGmail={handleGoogleSignIn}
              onTokenExpired={() => {
                clearCachedAccessToken();
                setGmailToken(null);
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
            <AutomationSettingsView
              ownerId={user.uid}
              userDisplayName={user.displayName || 'Deskline Operations'}
              settings={automationSettings}
              onSave={handleSaveAutomationSettings}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      {businessModalOpen && (
        <BusinessModal
          initial={editingBusiness}
          onClose={() => {
            setBusinessModalOpen(false);
            setEditingBusiness(null);
          }}
          onSave={handleSaveBusiness}
          onDelete={editingBusiness ? handleDeleteBusiness : undefined}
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
          onClose={() => {
            setTaskModalOpen(false);
            setEditingTask(null);
            setConvertingNeed(null);
            setEmailTaskPrefill(null);
          }}
          onSave={handleSaveTask}
          onDelete={editingTask ? handleDeleteTask : undefined}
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

      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-md shadow-lg max-w-sm">
          {toastMessage}
        </div>
      )}
    </div>
  );
}

function TaskWorkspaceTable({
  tasks,
  taskViewStyle,
  setTaskViewStyle,
  statusFilter,
  setStatusFilter,
  searchQuery,
  setSearchQuery,
  onStatusChange,
  onEditTask,
  onNewTask,
}: {
  tasks: Task[];
  taskViewStyle: 'list' | 'board';
  setTaskViewStyle: (v: 'list' | 'board') => void;
  statusFilter: 'All' | TaskStatus;
  setStatusFilter: (v: 'All' | TaskStatus) => void;
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  onStatusChange: (task: Task, status: TaskStatus) => void;
  onEditTask: (task: Task) => void;
  onNewTask: () => void;
}) {
  const columns: TaskStatus[] = [
    'To Do',
    'In Progress',
    'Awaiting Feedback',
    'Completed',
  ];

  return (
    <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks or clients..."
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-md w-56 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {(['All', 'To Do', 'In Progress', 'Awaiting Feedback', 'Completed'] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                    statusFilter === st
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st}
                </button>
              )
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setTaskViewStyle('list')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                taskViewStyle === 'list'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              List
            </button>
            <button
              type="button"
              onClick={() => setTaskViewStyle('board')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                taskViewStyle === 'board'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              Board
            </button>
          </div>
        </div>
      </div>

      {tasks.length === 0 ? (
        <div className="p-10 text-center">
          <Briefcase className="w-8 h-8 text-slate-400 mx-auto" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900">No Matching Tasks</h3>
          <p className="mt-1 text-xs text-slate-500">
            Create a task or adjust your status filter to see items here.
          </p>
          <button
            type="button"
            onClick={onNewTask}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md"
          >
            <Plus className="w-3.5 h-3.5" />
            New Task
          </button>
        </div>
      ) : taskViewStyle === 'list' ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-5">Task</th>
                <th className="py-3 px-4">Business</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4 text-right">Due Date</th>
                <th className="py-3 px-5 text-right">Hours</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {tasks.map((task) => (
                <tr key={task.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-5">
                    <button
                      type="button"
                      onClick={() => onEditTask(task)}
                      className="font-medium text-slate-900 hover:text-blue-700 text-left"
                    >
                      {task.title}
                    </button>
                    {task.milestoneTitle && (
                      <div className="text-xs text-slate-500 mt-0.5">
                        Milestone: {task.milestoneTitle}
                      </div>
                    )}
                    {task.clientFeedback && (
                      <div className="text-xs text-amber-700 mt-0.5">
                        Client feedback: {task.clientFeedback}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                    {task.businessName}
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={task.status}
                      onChange={(e) =>
                        onStatusChange(task, e.target.value as TaskStatus)
                      }
                      aria-label={`Status for ${task.title}`}
                      className="text-xs font-medium border border-slate-200 rounded px-2 py-1 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="To Do">To Do</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Awaiting Feedback">Awaiting Feedback</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </td>
                  <td className="py-3 px-4">
                    <PriorityText priority={task.priority} />
                  </td>
                  <td className="py-3 px-4 text-right text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    {task.dueDate || 'TBD'}
                  </td>
                  <td className="py-3 px-5 text-right text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    {task.loggedHours}/{task.estimatedHours}h
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 bg-slate-50/70">
          {columns.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col);
            return (
              <div key={col} className="space-y-3">
                <div className="flex items-center justify-between px-1 pb-2 border-b border-slate-200">
                  <TaskStatusLabel status={col} />
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {colTasks.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {colTasks.map((task) => (
                    <div
                      key={task.id}
                      className="bg-white border border-slate-200 rounded-md p-3.5 space-y-2.5"
                    >
                      <div className="text-xs text-slate-500 truncate">
                        {task.businessName}
                      </div>
                      <button
                        type="button"
                        onClick={() => onEditTask(task)}
                        className="text-sm font-semibold text-slate-900 hover:text-blue-700 text-left leading-snug block"
                      >
                        {task.title}
                      </button>
                      <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                        <PriorityText priority={task.priority} />
                        <span className="font-mono tabular-nums">
                          {task.dueDate || 'TBD'}
                        </span>
                      </div>
                      <select
                        value={task.status}
                        onChange={(e) =>
                          onStatusChange(task, e.target.value as TaskStatus)
                        }
                        aria-label={`Move ${task.title}`}
                        className="w-full text-xs border border-slate-200 rounded px-2 py-1.5 bg-slate-50 text-slate-800"
                      >
                        <option value="To Do">To Do</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Awaiting Feedback">Awaiting Feedback</option>
                        <option value="Completed">Completed</option>
                      </select>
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
    <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Client Needs, Intake Requests & SOP Assets
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Track everything your clients need and convert incoming requests into scheduled tasks
          </p>
        </div>
        <button
          type="button"
          onClick={onAddNeed}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Log Client Need
        </button>
      </div>

      {needs.length === 0 ? (
        <div className="p-10 text-center">
          <Inbox className="w-8 h-8 text-slate-400 mx-auto" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900">
            No Client Needs Logged
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Items submitted by clients from their Shared Portal or logged by you will appear here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200">
          {needs.map((need) => (
            <div
              key={need.id}
              className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                  <span className="font-medium text-slate-700">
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
                <h3 className="mt-1 text-sm font-semibold text-slate-900">
                  {need.title}
                </h3>
                {need.details && (
                  <p className="mt-1 text-sm text-slate-600">{need.details}</p>
                )}
              </div>

              {need.status === 'Open' && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onConvertToTask(need)}
                    className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors whitespace-nowrap"
                  >
                    Convert to Task
                  </button>
                  <button
                    type="button"
                    onClick={() => onFulfill(need)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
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
    <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200">
        <h2 className="text-sm font-semibold text-slate-900">
          Automated Notification & Email Dispatch Log ({notifications.length})
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Every status change to In Progress, Awaiting Feedback, or Completed is logged and sent to the client
        </p>
      </div>

      {notifications.length === 0 ? (
        <div className="p-10 text-center">
          <Bell className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="mt-2 text-sm text-slate-500">
            No status notifications triggered yet.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-5">Subject / Task</th>
                <th className="py-3 px-4">Business</th>
                <th className="py-3 px-4">Transition</th>
                <th className="py-3 px-4">Channel</th>
                <th className="py-3 px-4">Client Read</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {notifications.map((notif) => (
                <tr key={notif.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-5">
                    <div className="font-medium text-slate-900">{notif.subject}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      To {notif.clientEmail}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                    {notif.businessName}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                    {notif.previousStatus} → {notif.newStatus}
                  </td>
                  <td className="py-3 px-4">
                    <DeliveryChannelText mode={notif.deliveryMode} />
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                    {notif.clientRead ? 'Read' : 'Unread'}
                  </td>
                  <td className="py-3 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => onInspect(notif)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md whitespace-nowrap"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
