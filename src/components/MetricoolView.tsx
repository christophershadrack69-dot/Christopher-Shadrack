import {
  BarChart3,
  Check,
  Download,
  ExternalLink,
  ListPlus,
  MessageCircle,
  Search,
  Share2,
} from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { isValidHttpUrl } from '../lib/urls';
import { isValidWhatsappPhone } from '../lib/whatsapp';
import {
  BLUEPRINT_LIMITS,
  formatCurrencyAmount,
  sanitizeText,
  type Business,
  type MetricoolStatus,
  type PaymentRecord,
  type SocialAccount,
  type Task,
  type TaskStatus,
  type TimeEntry,
} from '../types';
import { Avatar } from './Avatar';
import { LoadingFallback } from './LoadingFallback';

const TaskStatusChart = lazy(() =>
  import('./TaskStatusChart').then((m) => ({ default: m.TaskStatusChart }))
);
const WeeklyProductivityChart = lazy(() =>
  import('./WeeklyProductivityChart').then((m) => ({
    default: m.WeeklyProductivityChart,
  }))
);

const METRICOOL_CHANNEL_OPTIONS = [
  'Instagram',
  'Facebook',
  'LinkedIn',
  'TikTok',
  'X / Twitter',
  'YouTube',
  'GBP',
  'Threads',
] as const;

const METRICOOL_QUICK_LINKS = [
  {
    label: 'Metricool Home',
    href: 'https://app.metricool.com',
  },
  {
    label: 'Content Planner',
    href: 'https://app.metricool.com/evolution/calendar',
  },
  {
    label: 'Analytics',
    href: 'https://app.metricool.com/evolution/analytics',
  },
  {
    label: 'Client Reports',
    href: 'https://app.metricool.com/evolution/reports',
  },
] as const;

export { isValidHttpUrl };

function escapeCsvCell(value: string | number): string {
  const raw = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function parseChannelsList(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

interface MetricoolViewProps {
  businesses: Business[];
  socialAccounts: SocialAccount[];
  tasks: Task[];
  timeEntries?: TimeEntry[];
  payments: PaymentRecord[];
  selectedBusinessId?: string | null;
  todayStr: string;
  onUpdateBusinessMetricool: (
    business: Business,
    data: {
      metricoolUrl: string;
      metricoolBrandName: string;
      metricoolChannels: string;
      metricoolStatus: MetricoolStatus;
    }
  ) => Promise<void>;
  onOpenBusinessWorkspace: (businessId: string) => void;
  onOpenSocialAccounts: (businessId?: string) => void;
  onEditClient: (business: Business) => void;
  onCreateSocialTask: (businessId: string) => void;
  onOpenWhatsapp: (businessId: string) => void;
  onDrillDownTaskStatus: (businessId: string, status: TaskStatus) => void;
}

export function MetricoolView({
  businesses,
  socialAccounts,
  tasks,
  timeEntries = [],
  payments,
  selectedBusinessId,
  todayStr,
  onUpdateBusinessMetricool,
  onOpenBusinessWorkspace,
  onOpenSocialAccounts,
  onEditClient,
  onCreateSocialTask,
  onOpenWhatsapp,
  onDrillDownTaskStatus,
}: MetricoolViewProps) {
  const [activeBizId, setActiveBizId] = useState<string>(
    selectedBusinessId || businesses[0]?.id || ''
  );
  const [chartBizId, setChartBizId] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'All' | MetricoolStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Form state for active client's Metricool configuration
  const [brandNameDraft, setBrandNameDraft] = useState('');
  const [metricoolUrlDraft, setMetricoolUrlDraft] = useState('');
  const [channelsDraft, setChannelsDraft] = useState('');
  const [statusDraft, setStatusDraft] = useState<MetricoolStatus>('Needs Setup');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (selectedBusinessId && businesses.some((b) => b.id === selectedBusinessId)) {
      setActiveBizId(selectedBusinessId);
    } else if (!activeBizId && businesses.length > 0) {
      setActiveBizId(businesses[0].id);
    } else if (activeBizId && !businesses.some((b) => b.id === activeBizId)) {
      setActiveBizId(businesses[0]?.id || '');
    }
  }, [selectedBusinessId, businesses, activeBizId]);

  const activeBusiness = useMemo(
    () => businesses.find((b) => b.id === activeBizId) ?? businesses[0] ?? null,
    [businesses, activeBizId]
  );

  useEffect(() => {
    if (!activeBusiness) {
      setBrandNameDraft('');
      setMetricoolUrlDraft('');
      setChannelsDraft('');
      setStatusDraft('Needs Setup');
      return;
    }
    setBrandNameDraft(activeBusiness.metricoolBrandName ?? activeBusiness.name ?? '');
    setMetricoolUrlDraft(activeBusiness.metricoolUrl ?? '');
    setChannelsDraft(activeBusiness.metricoolChannels ?? '');
    setStatusDraft(
      activeBusiness.metricoolStatus ??
        (isValidHttpUrl(activeBusiness.metricoolUrl) ? 'Connected' : 'Needs Setup')
    );
  }, [
    activeBusiness?.id,
    activeBusiness?.metricoolBrandName,
    activeBusiness?.metricoolUrl,
    activeBusiness?.metricoolChannels,
    activeBusiness?.metricoolStatus,
  ]);

  const summary = useMemo(() => {
    const connected = businesses.filter(
      (b) =>
        (b.metricoolStatus ?? (isValidHttpUrl(b.metricoolUrl) ? 'Connected' : 'Needs Setup')) ===
        'Connected'
    ).length;
    const needsSetup = businesses.filter(
      (b) =>
        (b.metricoolStatus ?? (isValidHttpUrl(b.metricoolUrl) ? 'Connected' : 'Needs Setup')) ===
        'Needs Setup'
    ).length;
    const activeTasks = tasks.filter(
      (t) => t.status !== 'Completed' && t.status !== 'Archive'
    ).length;
    const totalRetainer = businesses.reduce(
      (sum, b) => sum + (b.retainerHoursMonthly || 0),
      0
    );
    const totalLogged = businesses.reduce(
      (sum, b) => sum + (b.hoursLoggedMonthly || 0),
      0
    );
    const utilizationPct =
      totalRetainer > 0 ? Math.round((totalLogged / totalRetainer) * 100) : 0;
    return {
      connected,
      needsSetup,
      activeTasks,
      totalLogged: Math.round(totalLogged * 10) / 10,
      totalRetainer: Math.round(totalRetainer * 10) / 10,
      utilizationPct,
    };
  }, [businesses, tasks]);

  const clientRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return businesses
      .map((biz) => {
        const effectiveStatus: MetricoolStatus =
          biz.metricoolStatus ??
          (isValidHttpUrl(biz.metricoolUrl) ? 'Connected' : 'Needs Setup');
        const bizTasks = tasks.filter(
          (t) => t.businessId === biz.id && t.status !== 'Archive'
        );
        const openCount = bizTasks.filter((t) => t.status !== 'Completed').length;
        const completedCount = bizTasks.filter((t) => t.status === 'Completed').length;
        const overdueCount = bizTasks.filter(
          (t) =>
            t.status !== 'Completed' &&
            Boolean(t.dueDate) &&
            t.dueDate < todayStr
        ).length;
        const paidUsd = payments
          .filter(
            (p) =>
              p.businessId === biz.id &&
              p.status === 'Paid' &&
              p.currency === 'USD'
          )
          .reduce((sum, p) => sum + (p.amount || 0), 0);
        const paidKes = payments
          .filter(
            (p) =>
              p.businessId === biz.id &&
              p.status === 'Paid' &&
              p.currency === 'KES'
          )
          .reduce((sum, p) => sum + (p.amount || 0), 0);
        const utilization =
          biz.retainerHoursMonthly > 0
            ? Math.round((biz.hoursLoggedMonthly / biz.retainerHoursMonthly) * 100)
            : 0;
        const bizSocialAccounts = socialAccounts.filter(
          (a) => a.businessId === biz.id
        );
        return {
          biz,
          effectiveStatus,
          openCount,
          completedCount,
          overdueCount,
          paidUsd,
          paidKes,
          utilization,
          socialCount: bizSocialAccounts.length,
          channels: parseChannelsList(biz.metricoolChannels),
        };
      })
      .filter((row) => {
        if (statusFilter !== 'All' && row.effectiveStatus !== statusFilter) {
          return false;
        }
        if (!q) return true;
        return (
          row.biz.name.toLowerCase().includes(q) ||
          row.biz.clientName.toLowerCase().includes(q) ||
          (row.biz.metricoolBrandName ?? '').toLowerCase().includes(q) ||
          (row.biz.metricoolChannels ?? '').toLowerCase().includes(q)
        );
      });
  }, [businesses, socialAccounts, tasks, payments, todayStr, statusFilter, searchQuery]);

  const activeBusinessSocialAccounts = useMemo(
    () =>
      activeBusiness
        ? socialAccounts.filter((a) => a.businessId === activeBusiness.id)
        : [],
    [socialAccounts, activeBusiness]
  );

  const syncChannelsFromAccounts = () => {
    const existing = parseChannelsList(channelsDraft);
    const seen = new Set(existing.map((c) => c.toLowerCase()));
    const merged = [...existing];
    for (const acc of activeBusinessSocialAccounts) {
      const plat = acc.platform.trim();
      if (plat && !seen.has(plat.toLowerCase())) {
        seen.add(plat.toLowerCase());
        merged.push(plat);
      }
    }
    setChannelsDraft(merged.join(', ').slice(0, BLUEPRINT_LIMITS.channelsMax));
  };

  const activeChannelsSet = useMemo(
    () => new Set(parseChannelsList(channelsDraft).map((c) => c.toLowerCase())),
    [channelsDraft]
  );

  const toggleChannelChip = (channel: string) => {
    const current = parseChannelsList(channelsDraft);
    const exists = current.some(
      (c) => c.toLowerCase() === channel.toLowerCase()
    );
    const next = exists
      ? current.filter((c) => c.toLowerCase() !== channel.toLowerCase())
      : [...current, channel];
    setChannelsDraft(next.join(', ').slice(0, BLUEPRINT_LIMITS.channelsMax));
  };

  const handleSaveBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness || saving) return;
    setSaving(true);
    try {
      const cleanUrl = sanitizeText(metricoolUrlDraft, BLUEPRINT_LIMITS.urlMax);
      await onUpdateBusinessMetricool(activeBusiness, {
        metricoolUrl: cleanUrl,
        metricoolBrandName: sanitizeText(brandNameDraft, BLUEPRINT_LIMITS.nameMax),
        metricoolChannels: sanitizeText(
          channelsDraft,
          BLUEPRINT_LIMITS.channelsMax
        ),
        metricoolStatus: statusDraft,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Client Business',
      'Client Name',
      'Metricool Brand',
      'Metricool Status',
      'Metricool URL',
      'Channels',
      'Open Tasks',
      'Completed Tasks',
      'Overdue Tasks',
      'Logged Hours',
      'Retainer Hours',
      'Utilization %',
      'Paid Revenue (USD)',
      'Paid Revenue (KES)',
    ];
    const lines = [
      headers.map(escapeCsvCell).join(','),
      ...clientRows.map((row) =>
        [
          row.biz.name,
          row.biz.clientName,
          row.biz.metricoolBrandName || row.biz.name,
          row.effectiveStatus,
          row.biz.metricoolUrl || '',
          row.biz.metricoolChannels || '',
          row.openCount,
          row.completedCount,
          row.overdueCount,
          row.biz.hoursLoggedMonthly,
          row.biz.retainerHoursMonthly,
          row.utilization,
          row.paidUsd,
          row.paidKes,
        ]
          .map(escapeCsvCell)
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `deskline-metricool-clients-${todayStr}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const statusTone = (status: MetricoolStatus) => {
    if (status === 'Connected') {
      return 'text-emerald-700 dark:text-emerald-400';
    }
    if (status === 'Paused') {
      return 'text-slate-500 dark:text-slate-400';
    }
    return 'text-amber-700 dark:text-amber-400';
  };

  const inputClass =
    'w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600';

  return (
    <div className="space-y-6">
      {/* Top Metricool Launch & Export Header */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-900/60 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Metricool Client Management &amp; Metrics
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Link each client&apos;s Metricool brand, social planner, and report URL while tracking Deskline delivery hours and workload.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 flex-wrap shrink-0 w-full lg:w-auto">
          {METRICOOL_QUICK_LINKS.map((item) => (
            <a
              key={item.label}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap"
            >
              <span>{item.label}</span>
              <ExternalLink className="w-3 h-3 opacity-70" />
            </a>
          ))}
          {businesses.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          )}
        </div>
      </section>

      {/* 4-Column Metricool & Retainer KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Connected Brands
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
            {summary.connected}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            of {businesses.length} client accounts
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Needs Metricool Setup
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-bold text-amber-700 dark:text-amber-400 font-mono tabular-nums">
            {summary.needsSetup}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Clients missing brand link
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Active Deliverables
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
            {summary.activeTasks}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Open client tasks
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Retainer Utilization
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
            {summary.utilizationPct}%
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {summary.totalLogged} / {summary.totalRetainer}h logged
          </div>
        </div>
      </section>

      {businesses.length === 0 ? (
        <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg p-10 text-center">
          <Share2 className="w-8 h-8 text-blue-600 dark:text-blue-400 mx-auto" />
          <h2 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Add a Client to Manage Metricool Brands
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Create your first client business to attach their Metricool brand dashboard URL, connected social channels, and retainer metrics.
          </p>
        </section>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Per-Client Metricool Brand Manager */}
            <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 sm:p-6 space-y-5 h-fit">
              <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Client Metricool Brand Setup
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Save each client&apos;s Metricool brand link, social channels, and status
                </p>
              </div>

              <form onSubmit={handleSaveBrand} className="space-y-4">
                <div>
                  <label
                    htmlFor="metricool-client-select"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Client Business
                  </label>
                  <select
                    id="metricool-client-select"
                    value={activeBusiness?.id ?? ''}
                    onChange={(e) => setActiveBizId(e.target.value)}
                    className={inputClass}
                  >
                    {businesses.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} · {b.clientName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="metricool-brand-name"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Metricool Brand Name
                    </label>
                    <input
                      id="metricool-brand-name"
                      type="text"
                      maxLength={BLUEPRINT_LIMITS.nameMax}
                      value={brandNameDraft}
                      onChange={(e) => setBrandNameDraft(e.target.value)}
                      placeholder={activeBusiness?.name || 'Brand name'}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="metricool-status"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Metricool Status
                    </label>
                    <select
                      id="metricool-status"
                      value={statusDraft}
                      onChange={(e) =>
                        setStatusDraft(e.target.value as MetricoolStatus)
                      }
                      className={inputClass}
                    >
                      <option value="Connected">Connected</option>
                      <option value="Needs Setup">Needs Setup</option>
                      <option value="Paused">Paused</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="metricool-brand-url"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Metricool Brand / Analytics / Report URL
                  </label>
                  <input
                    id="metricool-brand-url"
                    type="url"
                    maxLength={BLUEPRINT_LIMITS.urlMax}
                    value={metricoolUrlDraft}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMetricoolUrlDraft(val);
                      if (isValidHttpUrl(val) && statusDraft === 'Needs Setup') {
                        setStatusDraft('Connected');
                      }
                    }}
                    placeholder="https://app.metricool.com/evolution/analytics?blogId=..."
                    className={inputClass}
                  />
                </div>

                <div>
                  <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Quick Channel Tags
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {METRICOOL_CHANNEL_OPTIONS.map((channel) => {
                      const active = activeChannelsSet.has(channel.toLowerCase());
                      return (
                        <button
                          key={channel}
                          type="button"
                          onClick={() => toggleChannelChip(channel)}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                            active
                              ? 'bg-blue-700 text-white border-blue-700'
                              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                          }`}
                        >
                          {channel}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    id="metricool-channels"
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.channelsMax}
                    value={channelsDraft}
                    onChange={(e) => setChannelsDraft(e.target.value)}
                    placeholder="Instagram, LinkedIn, TikTok, GBP..."
                    className={inputClass}
                  />
                  {activeBusinessSocialAccounts.length > 0 && (
                    <button
                      type="button"
                      onClick={syncChannelsFromAccounts}
                      className="mt-2 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      Sync {activeBusinessSocialAccounts.length} linked social account platform
                      {activeBusinessSocialAccounts.length === 1 ? '' : 's'}
                    </button>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2">
                  <button
                    type="submit"
                    disabled={saving || !activeBusiness}
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {saving ? 'Saving...' : 'Save Metricool Brand'}
                  </button>

                  {isValidHttpUrl(metricoolUrlDraft) && (
                    <a
                      href={metricoolUrlDraft.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-md transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open Brand
                    </a>
                  )}
                </div>
              </form>

              {activeBusiness && (
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Managed Social Accounts ({activeBusinessSocialAccounts.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenSocialAccounts(activeBusiness.id)}
                      className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      Manage All Platforms
                    </button>
                  </div>

                  {activeBusinessSocialAccounts.length > 0 ? (
                    <div className="space-y-1.5">
                      {activeBusinessSocialAccounts.slice(0, 4).map((acc) => (
                        <div
                          key={acc.id}
                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-800/70 text-xs"
                        >
                          <div className="min-w-0 truncate">
                            <span className="font-semibold text-slate-700 dark:text-slate-200">
                              {acc.platform}
                            </span>{' '}
                            <span className="text-slate-500 dark:text-slate-400">
                              {acc.handle}
                            </span>
                          </div>
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
                            {acc.status}
                          </span>
                        </div>
                      ))}
                      {activeBusinessSocialAccounts.length > 4 && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          +{activeBusinessSocialAccounts.length - 4} more accounts
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      No social handles logged yet for {activeBusiness.name}.
                    </p>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onOpenSocialAccounts(activeBusiness.id)}
                      className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md"
                    >
                      <Share2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      Social Accounts
                    </button>
                    <button
                      type="button"
                      onClick={() => onCreateSocialTask(activeBusiness.id)}
                      className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md"
                    >
                      <ListPlus className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      New Content Task
                    </button>
                    {isValidWhatsappPhone(activeBusiness.clientWhatsapp) && (
                      <button
                        type="button"
                        onClick={() => onOpenWhatsapp(activeBusiness.id)}
                        className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-md"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp Client
                      </button>
                    )}
                  </div>
                </div>
              )}
            </section>

            {/* Right Column: Client Metricool & Workload Matrix */}
            <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
              <div className="px-4 sm:px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Client Brands &amp; Performance Matrix
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Select any client to update their Metricool brand or open their workspace
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
                  <div className="relative w-full sm:w-44">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search brand..."
                      className="w-full min-h-[44px] sm:min-h-0 pl-8 pr-3 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>
              </div>

              <div className="px-4 sm:px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex items-center gap-1.5 flex-wrap">
                {(['All', 'Connected', 'Needs Setup', 'Paused'] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`min-h-[44px] sm:min-h-0 px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                        statusFilter === st
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {st}
                    </button>
                  )
                )}
              </div>

              {clientRows.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  No client brands match the current filter.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {clientRows.map(
                    ({
                      biz,
                      effectiveStatus,
                      openCount,
                      completedCount,
                      overdueCount,
                      paidUsd,
                      paidKes,
                      utilization,
                      socialCount,
                      channels,
                    }) => {
                      const isSelected = activeBusiness?.id === biz.id;
                      const hasUrl = isValidHttpUrl(biz.metricoolUrl);
                      return (
                        <div
                          key={biz.id}
                          className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                            isSelected
                              ? 'bg-blue-50/45 dark:bg-blue-950/20'
                              : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setActiveBizId(biz.id)}
                            className="flex items-start gap-3 min-w-0 text-left flex-1"
                          >
                            <Avatar src={biz.avatarUrl} name={biz.name} size="md" />
                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                                  {biz.metricoolBrandName || biz.name}
                                </span>
                                <span
                                  className="text-slate-300 dark:text-slate-700"
                                  aria-hidden="true"
                                >
                                  ·
                                </span>
                                <span
                                  className={`text-xs font-semibold ${statusTone(
                                    effectiveStatus
                                  )}`}
                                >
                                  {effectiveStatus}
                                </span>
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                {biz.name} · {biz.clientName}
                              </div>
                              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums flex-wrap">
                                <span>{openCount} open</span>
                                <span aria-hidden="true">·</span>
                                <span>{completedCount} done</span>
                                <span aria-hidden="true">·</span>
                                <span>{socialCount} social</span>
                                {overdueCount > 0 && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-red-600 dark:text-red-400 font-semibold">
                                      {overdueCount} overdue
                                    </span>
                                  </>
                                )}
                                <span aria-hidden="true">·</span>
                                <span>{utilization}% retainer</span>
                                {paidUsd > 0 && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>{formatCurrencyAmount(paidUsd, 'USD')}</span>
                                  </>
                                )}
                                {paidKes > 0 && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>{formatCurrencyAmount(paidKes, 'KES')}</span>
                                  </>
                                )}
                              </div>
                              {channels.length > 0 && (
                                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                  Channels: {channels.join(', ')}
                                </div>
                              )}
                            </div>
                          </button>

                          <div className="flex flex-col sm:flex-row sm:items-center gap-2 shrink-0 flex-wrap w-full sm:w-auto">
                            {hasUrl ? (
                              <a
                                href={biz.metricoolUrl!.trim()}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-md whitespace-nowrap transition-colors"
                              >
                                <BarChart3 className="w-3.5 h-3.5" />
                                Metricool
                              </a>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setActiveBizId(biz.id)}
                                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-2.5 py-1.5 text-xs font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 hover:bg-amber-100 dark:hover:bg-amber-900/50 rounded-md whitespace-nowrap transition-colors"
                              >
                                Link Brand
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onOpenBusinessWorkspace(biz.id)}
                              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap transition-colors"
                            >
                              Workspace
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditClient(biz)}
                              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap transition-colors"
                            >
                              Edit
                            </button>
                          </div>
                        </div>
                      );
                    }
                  )}
                </div>
              )}
            </section>
          </div>

          {/* Live Deskline Client Productivity & Task Bottleneck Analytics */}
          <div className="space-y-6">
            <Suspense
              fallback={<LoadingFallback variant="chart" label="Loading productivity chart..." />}
            >
              <WeeklyProductivityChart
                businesses={businesses}
                tasks={tasks}
                timeEntries={timeEntries}
                highlightedBusinessId={activeBusiness?.id}
                onSelectBusiness={(bizId) => {
                  setActiveBizId(bizId);
                  setChartBizId(bizId);
                }}
              />
            </Suspense>

            <Suspense
              fallback={<LoadingFallback variant="chart" label="Loading task breakdown chart..." />}
            >
              <TaskStatusChart
                tasks={tasks}
                businesses={businesses}
                selectedBizId={chartBizId}
                onSelectBizId={setChartBizId}
                onDrillDownStatus={(status) =>
                  onDrillDownTaskStatus(chartBizId, status)
                }
              />
            </Suspense>
          </div>
        </>
      )}
    </div>
  );
}
