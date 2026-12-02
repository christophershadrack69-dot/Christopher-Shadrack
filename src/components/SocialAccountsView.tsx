import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  ListPlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  BLUEPRINT_LIMITS,
  clampNumber,
  sanitizeText,
  type Business,
  type SocialAccount,
  type SocialAccountStatus,
} from '../types';
import { isValidHttpUrl } from './MetricoolView';

export const PRESET_SOCIAL_PLATFORMS = [
  'Instagram',
  'TikTok',
  'Facebook',
  'LinkedIn',
  'X / Twitter',
  'YouTube',
  'Pinterest',
  'Threads',
  'Snapchat',
  'WhatsApp Business',
  'Google Business Profile',
  'Reddit',
  'Discord',
] as const;

const SOCIAL_STATUS_OPTIONS: SocialAccountStatus[] = [
  'Active',
  'Needs Access',
  'Audit Required',
  'Paused',
];

function formatCompactReach(count: number): string {
  if (!Number.isFinite(count) || count <= 0) return '0';
  if (count >= 1_000_000) {
    return `${(count / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (count >= 1_000) {
    return `${(count / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return count.toLocaleString('en-US');
}

function getStatusTextClass(status: SocialAccountStatus): string {
  if (status === 'Active') return 'text-emerald-700 dark:text-emerald-400';
  if (status === 'Needs Access') return 'text-amber-700 dark:text-amber-400';
  if (status === 'Audit Required') return 'text-red-700 dark:text-red-400';
  return 'text-slate-500 dark:text-slate-400';
}

export interface SocialAccountFormPayload {
  id?: string;
  businessId: string;
  platform: string;
  handle: string;
  profileUrl: string;
  status: SocialAccountStatus;
  postingCadence: string;
  followersCount: number;
  accessMethod: string;
  contentPillars: string;
  notes: string;
  lastPostedDate: string;
}

interface SocialAccountsViewProps {
  accounts: SocialAccount[];
  businesses: Business[];
  lockedBusinessId?: string | null;
  onSaveAccount: (payload: SocialAccountFormPayload) => Promise<void>;
  onUpdateStatus: (
    account: SocialAccount,
    status: SocialAccountStatus
  ) => Promise<void>;
  onDeleteAccount: (account: SocialAccount) => Promise<void>;
  onCreateContentTask: (account: SocialAccount) => void;
  onOpenBusinessWorkspace?: (businessId: string) => void;
}

export function SocialAccountsView({
  accounts,
  businesses,
  lockedBusinessId,
  onSaveAccount,
  onUpdateStatus,
  onDeleteAccount,
  onCreateContentTask,
  onOpenBusinessWorkspace,
}: SocialAccountsViewProps) {
  const [clientFilter, setClientFilter] = useState<string>(
    lockedBusinessId || 'all'
  );
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'All' | SocialAccountStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<SocialAccount | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [formBusinessId, setFormBusinessId] = useState('');
  const [formPlatform, setFormPlatform] = useState('Instagram');
  const [formHandle, setFormHandle] = useState('');
  const [formProfileUrl, setFormProfileUrl] = useState('');
  const [formStatus, setFormStatus] = useState<SocialAccountStatus>('Active');
  const [formFollowers, setFormFollowers] = useState('0');
  const [formCadence, setFormCadence] = useState('');
  const [formAccessMethod, setFormAccessMethod] = useState('');
  const [formPillars, setFormPillars] = useState('');
  const [formLastPosted, setFormLastPosted] = useState('');
  const [formNotes, setFormNotes] = useState('');

  const effectiveBusinessFilter = lockedBusinessId || clientFilter;

  const scopedAccounts = useMemo(() => {
    if (effectiveBusinessFilter === 'all') return accounts;
    return accounts.filter((a) => a.businessId === effectiveBusinessFilter);
  }, [accounts, effectiveBusinessFilter]);

  const allPlatformOptions = useMemo(() => {
    const set = new Set<string>(PRESET_SOCIAL_PLATFORMS);
    for (const acc of accounts) {
      if (acc.platform.trim()) set.add(acc.platform.trim());
    }
    return Array.from(set);
  }, [accounts]);

  const filteredAccounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedAccounts.filter((acc) => {
      if (platformFilter !== 'all' && acc.platform !== platformFilter) {
        return false;
      }
      if (statusFilter !== 'All' && acc.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        acc.platform.toLowerCase().includes(q) ||
        acc.handle.toLowerCase().includes(q) ||
        acc.businessName.toLowerCase().includes(q) ||
        (acc.accessMethod || '').toLowerCase().includes(q) ||
        (acc.contentPillars || '').toLowerCase().includes(q) ||
        (acc.notes || '').toLowerCase().includes(q)
      );
    });
  }, [scopedAccounts, platformFilter, statusFilter, searchQuery]);

  const activeCount = scopedAccounts.filter((a) => a.status === 'Active').length;
  const attentionCount = scopedAccounts.filter(
    (a) => a.status === 'Needs Access' || a.status === 'Audit Required'
  ).length;
  const totalReach = scopedAccounts.reduce(
    (sum, a) => sum + (Number.isFinite(a.followersCount) ? a.followersCount : 0),
    0
  );
  const uniquePlatformsCount = new Set(
    scopedAccounts.map((a) => a.platform.trim().toLowerCase()).filter(Boolean)
  ).size;

  const openCreateModal = () => {
    setEditingAccount(null);
    setFormBusinessId(
      lockedBusinessId ||
        (clientFilter !== 'all' ? clientFilter : businesses[0]?.id || '')
    );
    setFormPlatform('Instagram');
    setFormHandle('');
    setFormProfileUrl('');
    setFormStatus('Active');
    setFormFollowers('0');
    setFormCadence('');
    setFormAccessMethod('');
    setFormPillars('');
    setFormLastPosted('');
    setFormNotes('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (acc: SocialAccount) => {
    setEditingAccount(acc);
    setFormBusinessId(acc.businessId);
    setFormPlatform(acc.platform);
    setFormHandle(acc.handle);
    setFormProfileUrl(acc.profileUrl || '');
    setFormStatus(acc.status);
    setFormFollowers(String(acc.followersCount ?? 0));
    setFormCadence(acc.postingCadence || '');
    setFormAccessMethod(acc.accessMethod || '');
    setFormPillars(acc.contentPillars || '');
    setFormLastPosted(acc.lastPostedDate || '');
    setFormNotes(acc.notes || '');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const targetBizId = lockedBusinessId || formBusinessId;
    if (!targetBizId) {
      setFormError('Select a client business first.');
      return;
    }
    const cleanPlatform = sanitizeText(
      formPlatform,
      BLUEPRINT_LIMITS.platformMax
    );
    const cleanHandle = sanitizeText(formHandle, BLUEPRINT_LIMITS.nameMax);
    if (!cleanPlatform) {
      setFormError('Enter or select a social media platform.');
      return;
    }
    if (!cleanHandle) {
      setFormError('Enter the account handle or page name.');
      return;
    }
    const cleanUrl = sanitizeText(formProfileUrl, BLUEPRINT_LIMITS.urlMax);
    if (cleanUrl && !isValidHttpUrl(cleanUrl)) {
      setFormError('Profile URL must start with https:// or http://');
      return;
    }

    setFormError(null);
    setSaving(true);
    try {
      await onSaveAccount({
        id: editingAccount?.id,
        businessId: targetBizId,
        platform: cleanPlatform,
        handle: cleanHandle,
        profileUrl: cleanUrl,
        status: formStatus,
        postingCadence: sanitizeText(formCadence, BLUEPRINT_LIMITS.cadenceMax),
        followersCount: Math.round(
          clampNumber(Number(formFollowers) || 0, 0, 1_000_000_000)
        ),
        accessMethod: sanitizeText(
          formAccessMethod,
          BLUEPRINT_LIMITS.accessMethodMax
        ),
        contentPillars: sanitizeText(
          formPillars,
          BLUEPRINT_LIMITS.contentPillarsMax
        ),
        notes: sanitizeText(formNotes, BLUEPRINT_LIMITS.notesMax),
        lastPostedDate: sanitizeText(formLastPosted, BLUEPRINT_LIMITS.dateMax),
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleCopyHandle = async (acc: SocialAccount) => {
    try {
      await navigator.clipboard.writeText(acc.handle);
      setCopiedId(acc.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === acc.id ? null : prev));
      }, 2000);
    } catch {
      // Clipboard blocked in restricted contexts
    }
  };

  const handleInlineStatusChange = async (
    acc: SocialAccount,
    nextStatus: SocialAccountStatus
  ) => {
    if (acc.status === nextStatus || updatingStatusId) return;
    setUpdatingStatusId(acc.id);
    try {
      await onUpdateStatus(acc, nextStatus);
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleConfirmDelete = async (acc: SocialAccount) => {
    if (deletingId) return;
    setDeletingId(acc.id);
    try {
      await onDeleteAccount(acc);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600';

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <h1 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Social Media Accounts
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage client profiles, delegation access, posting cadence, and content pillars across any social platform.
          </p>
        </div>
        <button
          type="button"
          disabled={businesses.length === 0}
          onClick={openCreateModal}
          className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Social Account
        </button>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Accounts
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
            {scopedAccounts.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {uniquePlatformsCount} platform{uniquePlatformsCount === 1 ? '' : 's'}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Active
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-bold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
            {activeCount}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Ready for publishing
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Needs Access / Audit
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-bold text-amber-700 dark:text-amber-400 font-mono tabular-nums">
            {attentionCount}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Pending permissions or review
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Reach
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
            {formatCompactReach(totalReach)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {totalReach.toLocaleString('en-US')} followers
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {!lockedBusinessId && (
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Client Business
              </label>
              <select
                value={clientFilter}
                onChange={(e) => setClientFilter(e.target.value)}
                aria-label="Filter by client business"
                className={inputClass}
              >
                <option value="all">All Clients ({businesses.length})</option>
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Social Platform
            </label>
            <select
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value)}
              aria-label="Filter by social platform"
              className={inputClass}
            >
              <option value="all">All Platforms</option>
              {allPlatformOptions.map((plat) => (
                <option key={plat} value={plat}>
                  {plat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Account Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'All' | SocialAccountStatus)
              }
              aria-label="Filter by status"
              className={inputClass}
            >
              <option value="All">All Statuses</option>
              {SOCIAL_STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className={lockedBusinessId ? 'sm:col-span-2 lg:col-span-2' : ''}>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Search
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Handle, platform, access, pillars..."
                className={`${inputClass} pl-8`}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Accounts Table / List */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        {businesses.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            Add a client business first to track and manage their social media accounts.
          </div>
        ) : filteredAccounts.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <Globe className="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto" />
            <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
              No social media accounts match your view
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Add Instagram, TikTok, LinkedIn, YouTube, X, WhatsApp Business, or any custom platform for this client.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Social Account
            </button>
          </div>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="lg:hidden divide-y divide-slate-200 dark:divide-slate-800">
              {filteredAccounts.map((acc) => (
                <div key={acc.id} className="p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
                          {acc.platform}
                        </span>
                        {!lockedBusinessId && (
                          <>
                            <span className="text-slate-300 dark:text-slate-700">·</span>
                            <button
                              type="button"
                              onClick={() => onOpenBusinessWorkspace?.(acc.businessId)}
                              className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 truncate"
                            >
                              {acc.businessName}
                            </button>
                          </>
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 break-all">
                          {acc.handle}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyHandle(acc)}
                          title="Copy handle"
                          aria-label={`Copy handle ${acc.handle}`}
                          className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        >
                          {copiedId === acc.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <select
                      value={acc.status}
                      disabled={updatingStatusId === acc.id}
                      onChange={(e) =>
                        handleInlineStatusChange(
                          acc,
                          e.target.value as SocialAccountStatus
                        )
                      }
                      aria-label={`Status for ${acc.platform} ${acc.handle}`}
                      className={`w-full sm:w-auto min-h-[44px] sm:min-h-0 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1.5 ${getStatusTextClass(
                        acc.status
                      )}`}
                    >
                      {SOCIAL_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <div>
                      <span className="text-slate-400">Followers:</span>{' '}
                      <span className="font-mono tabular-nums font-medium">
                        {formatCompactReach(acc.followersCount)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Cadence:</span>{' '}
                      <span>{acc.postingCadence || 'Not set'}</span>
                    </div>
                    {acc.accessMethod && (
                      <div className="sm:col-span-2">
                        <span className="text-slate-400">Access:</span>{' '}
                        <span>{acc.accessMethod}</span>
                      </div>
                    )}
                    {acc.contentPillars && (
                      <div className="sm:col-span-2">
                        <span className="text-slate-400">Pillars:</span>{' '}
                        <span>{acc.contentPillars}</span>
                      </div>
                    )}
                    {acc.lastPostedDate && (
                      <div className="sm:col-span-2 font-mono tabular-nums">
                        <span className="text-slate-400 font-sans">Last posted:</span>{' '}
                        {acc.lastPostedDate}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 flex-wrap pt-1">
                    {isValidHttpUrl(acc.profileUrl) && (
                      <a
                        href={acc.profileUrl!.trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900 rounded"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Open Profile
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onCreateContentTask(acc)}
                      className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded"
                    >
                      <ListPlus className="w-3 h-3" />
                      New Task
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(acc)}
                      className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded"
                    >
                      <Pencil className="w-3 h-3" />
                      Edit
                    </button>
                    {confirmDeleteId === acc.id ? (
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 w-full sm:w-auto">
                        <button
                          type="button"
                          disabled={deletingId === acc.id}
                          onClick={() => handleConfirmDelete(acc)}
                          className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:text-slate-800 dark:hover:text-slate-200 rounded"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(acc.id)}
                        className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/40 rounded"
                      >
                        <Trash2 className="w-3 h-3" />
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {!lockedBusinessId && <th className="py-3 px-4">Client</th>}
                    <th className="py-3 px-4">Platform &amp; Handle</th>
                    <th className="py-3 px-4">Reach</th>
                    <th className="py-3 px-4">Cadence &amp; Pillars</th>
                    <th className="py-3 px-4">Access Method</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                  {filteredAccounts.map((acc) => (
                    <tr
                      key={acc.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      {!lockedBusinessId && (
                        <td className="py-3.5 px-4 align-top">
                          <button
                            type="button"
                            onClick={() => onOpenBusinessWorkspace?.(acc.businessId)}
                            className="font-medium text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 text-left"
                          >
                            {acc.businessName}
                          </button>
                        </td>
                      )}

                      <td className="py-3.5 px-4 align-top">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
                          {acc.platform}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {acc.handle}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyHandle(acc)}
                            title="Copy handle"
                            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                          >
                            {copiedId === acc.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          {isValidHttpUrl(acc.profileUrl) && (
                            <a
                              href={acc.profileUrl!.trim()}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Open profile URL"
                              className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                        {acc.lastPostedDate && (
                          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                            Last posted {acc.lastPostedDate}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 align-top font-mono tabular-nums">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {formatCompactReach(acc.followersCount)}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {acc.followersCount.toLocaleString('en-US')}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 align-top max-w-xs">
                        <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                          {acc.postingCadence || 'Cadence not set'}
                        </div>
                        {acc.contentPillars && (
                          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                            {acc.contentPillars}
                          </div>
                        )}
                        {acc.notes && (
                          <div className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500 line-clamp-1">
                            {acc.notes}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 align-top">
                        <span className="text-xs text-slate-700 dark:text-slate-300">
                          {acc.accessMethod || 'Delegation not recorded'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 align-top">
                        <select
                          value={acc.status}
                          disabled={updatingStatusId === acc.id}
                          onChange={(e) =>
                            handleInlineStatusChange(
                              acc,
                              e.target.value as SocialAccountStatus
                            )
                          }
                          aria-label={`Status for ${acc.platform} ${acc.handle}`}
                          className={`text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 ${getStatusTextClass(
                            acc.status
                          )}`}
                        >
                          {SOCIAL_STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onCreateContentTask(acc)}
                            title="Create social content task"
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded"
                          >
                            <ListPlus className="w-3.5 h-3.5" />
                            Task
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(acc)}
                            title="Edit account"
                            className="p-1.5 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {confirmDeleteId === acc.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                disabled={deletingId === acc.id}
                                onClick={() => handleConfirmDelete(acc)}
                                className="px-2 py-1 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-1.5 py-1 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(acc.id)}
                              title="Remove account"
                              className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded hover:bg-red-50 dark:hover:bg-red-950/40"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Add / Edit Social Media Account Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="px-4 sm:px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {editingAccount ? 'Edit Social Account' : 'Add Social Account'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Choose any preset platform or type any custom social network name.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4">
              {formError && (
                <div className="p-3 rounded-md bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                  {formError}
                </div>
              )}

              {!lockedBusinessId && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Client Business *
                  </label>
                  <select
                    required
                    disabled={Boolean(editingAccount)}
                    value={formBusinessId}
                    onChange={(e) => setFormBusinessId(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Select client business</option>
                    {businesses.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.clientName})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Social Platform (Presets or Custom) *
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {PRESET_SOCIAL_PLATFORMS.map((plat) => {
                    const active = formPlatform === plat;
                    return (
                      <button
                        key={plat}
                        type="button"
                        onClick={() => setFormPlatform(plat)}
                        className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors ${
                          active
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                        }`}
                      >
                        {plat}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.platformMax}
                  value={formPlatform}
                  onChange={(e) => setFormPlatform(e.target.value)}
                  placeholder="Or type any platform (e.g. Substack, Bluesky, Twitch, Telegram)"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Account Handle / Page Name *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={BLUEPRINT_LIMITS.nameMax}
                    value={formHandle}
                    onChange={(e) => setFormHandle(e.target.value)}
                    placeholder="@brandname"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Profile URL
                  </label>
                  <input
                    type="url"
                    maxLength={BLUEPRINT_LIMITS.urlMax}
                    value={formProfileUrl}
                    onChange={(e) => setFormProfileUrl(e.target.value)}
                    placeholder="https://instagram.com/brandname"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Status *
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) =>
                      setFormStatus(e.target.value as SocialAccountStatus)
                    }
                    className={inputClass}
                  >
                    {SOCIAL_STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Followers / Subscribers
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={1_000_000_000}
                    value={formFollowers}
                    onChange={(e) => setFormFollowers(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Last Posted Date
                  </label>
                  <input
                    type="date"
                    value={formLastPosted}
                    onChange={(e) => setFormLastPosted(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Posting Cadence
                  </label>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.cadenceMax}
                    value={formCadence}
                    onChange={(e) => setFormCadence(e.target.value)}
                    placeholder="e.g. 4x / week + Daily Stories"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Access &amp; Delegation Method
                  </label>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.accessMethodMax}
                    value={formAccessMethod}
                    onChange={(e) => setFormAccessMethod(e.target.value)}
                    placeholder="e.g. Meta Business Suite Admin, Metricool"
                    className={inputClass}
                  />
                  <p className="mt-1 text-[11px] text-slate-400">
                    Record delegated role or tool only (never store passwords).
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Content Pillars
                </label>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.contentPillarsMax}
                  value={formPillars}
                  onChange={(e) => setFormPillars(e.target.value)}
                  placeholder="e.g. Thought Leadership, Case Studies, Reels, Community Q&A"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Account Notes
                </label>
                <textarea
                  rows={3}
                  maxLength={BLUEPRINT_LIMITS.notesMax}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Brand voice notes, hashtag bank link, approval contacts, or audit findings..."
                  className={inputClass}
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 sm:border-transparent hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-md"
                >
                  {saving
                    ? 'Saving...'
                    : editingAccount
                      ? 'Save Changes'
                      : 'Add Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
