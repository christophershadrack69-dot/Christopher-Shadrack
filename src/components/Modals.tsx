import { Mail, MessageCircle, PackageCheck, Phone, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import {
  buildWhatsappDeliverableMessage,
  buildWhatsappUrl,
} from '../lib/whatsapp';
import {
  formatBillingCycleLabel,
  formatTaskStatusLabel,
  type BillingCycle,
  type Business,
  type BusinessStatus,
  type ClientNeed,
  type CurrencyCode,
  type MetricoolStatus,
  type Milestone,
  type MilestoneStatus,
  type NeedType,
  type NeedUrgency,
  type ServicePackage,
  type StatusNotification,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from '../types';
import { DeliveryChannelText } from './StatusViews';

interface BusinessModalProps {
  initial?: Business | null;
  services?: ServicePackage[];
  defaultVaWhatsapp?: string;
  onClose: () => void;
  onSave: (data: {
    name: string;
    industry: string;
    clientName: string;
    clientEmail: string;
    clientWhatsapp: string;
    vaWhatsapp: string;
    metricoolUrl: string;
    metricoolBrandName: string;
    metricoolChannels: string;
    metricoolStatus: MetricoolStatus;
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
  }) => Promise<void>;
  onDelete?: (business: Business) => Promise<void>;
}

export function BusinessModal({
  initial,
  services = [],
  defaultVaWhatsapp = '',
  onClose,
  onSave,
  onDelete,
}: BusinessModalProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [industry, setIndustry] = useState(initial?.industry ?? '');
  const [clientName, setClientName] = useState(initial?.clientName ?? '');
  const [clientEmail, setClientEmail] = useState(initial?.clientEmail ?? '');
  const [clientWhatsapp, setClientWhatsapp] = useState(initial?.clientWhatsapp ?? '');
  const [vaWhatsapp, setVaWhatsapp] = useState(
    initial ? initial.vaWhatsapp ?? '' : defaultVaWhatsapp
  );
  const [metricoolBrandName, setMetricoolBrandName] = useState(
    initial?.metricoolBrandName ?? ''
  );
  const [metricoolUrl, setMetricoolUrl] = useState(initial?.metricoolUrl ?? '');
  const [metricoolChannels, setMetricoolChannels] = useState(
    initial?.metricoolChannels ?? ''
  );
  const [metricoolStatus, setMetricoolStatus] = useState<MetricoolStatus>(
    initial?.metricoolStatus ?? 'Needs Setup'
  );
  const [selectedServiceId, setSelectedServiceId] = useState(
    initial?.selectedServiceId ?? ''
  );
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(
    initial?.billingCycle ?? 'monthly'
  );
  const [billingCurrency, setBillingCurrency] = useState<CurrencyCode>(
    initial?.billingCurrency ?? 'KES'
  );
  const [retainerHoursMonthly, setRetainerHoursMonthly] = useState(
    String(initial?.retainerHoursMonthly ?? 10)
  );
  const [hoursLoggedMonthly, setHoursLoggedMonthly] = useState(
    String(initial?.hoursLoggedMonthly ?? 0)
  );
  const [status, setStatus] = useState<BusinessStatus>(initial?.status ?? 'Active');
  const [summaryNotes, setSummaryNotes] = useState(initial?.summaryNotes ?? '');
  const [autoNotifyOnProgress, setAutoNotifyOnProgress] = useState(
    initial?.autoNotifyOnProgress ?? true
  );
  const [autoNotifyOnFeedback, setAutoNotifyOnFeedback] = useState(
    initial?.autoNotifyOnFeedback ?? true
  );
  const [autoNotifyOnCompleted, setAutoNotifyOnCompleted] = useState(
    initial?.autoNotifyOnCompleted ?? true
  );
  const [saving, setSaving] = useState(false);

  const handleServiceChange = (nextId: string) => {
    setSelectedServiceId(nextId);
    const svc = services.find((s) => s.id === nextId);
    if (svc) {
      setBillingCycle(svc.billingCycle);
      setRetainerHoursMonthly(String(svc.includedHoursMonthly));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const svc = services.find((s) => s.id === selectedServiceId);
      await onSave({
        name,
        industry,
        clientName,
        clientEmail,
        clientWhatsapp,
        vaWhatsapp,
        metricoolUrl,
        metricoolBrandName,
        metricoolChannels,
        metricoolStatus,
        retainerHoursMonthly: Number(retainerHoursMonthly) || 0,
        hoursLoggedMonthly: Number(hoursLoggedMonthly) || 0,
        status,
        summaryNotes,
        autoNotifyOnProgress,
        autoNotifyOnFeedback,
        autoNotifyOnCompleted,
        selectedServiceId: svc ? svc.id : '',
        selectedServiceName: svc ? svc.name : '',
        billingCycle,
        billingCurrency,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/75 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {initial ? 'Edit Client Business' : 'Add Client Business'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Business Name
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Savannah Roasters Ltd"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Industry
              </label>
              <input
                type="text"
                maxLength={80}
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="E-Commerce, Architecture, SaaS..."
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Primary Client Name
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="e.g., Jane Doe"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Client Email (Portal Access &amp; Updates)
              </label>
              <input
                type="email"
                required
                maxLength={200}
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="client@company.com"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Client WhatsApp # (Optional)
              </label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="tel"
                  maxLength={40}
                  value={clientWhatsapp}
                  onChange={(e) => setClientWhatsapp(e.target.value)}
                  placeholder="+254712345678"
                  className={`${inputClass} pl-8 font-mono tabular-nums`}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Your VA WhatsApp on Portal (Optional)
              </label>
              <div className="relative">
                <MessageCircle className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="tel"
                  maxLength={40}
                  value={vaWhatsapp}
                  onChange={(e) => setVaWhatsapp(e.target.value)}
                  placeholder={defaultVaWhatsapp || '+254712345678'}
                  className={`${inputClass} pl-8 font-mono tabular-nums`}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Metricool Brand Name (Optional)
              </label>
              <input
                type="text"
                maxLength={120}
                value={metricoolBrandName}
                onChange={(e) => setMetricoolBrandName(e.target.value)}
                placeholder="e.g., Savannah Roasters Social"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Metricool Status
              </label>
              <select
                value={metricoolStatus}
                onChange={(e) =>
                  setMetricoolStatus(e.target.value as MetricoolStatus)
                }
                className={inputClass}
              >
                <option value="Needs Setup">Needs Setup</option>
                <option value="Connected">Connected</option>
                <option value="Paused">Paused</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Metricool Brand / Report URL (Optional)
              </label>
              <input
                type="url"
                maxLength={500}
                value={metricoolUrl}
                onChange={(e) => setMetricoolUrl(e.target.value)}
                placeholder="https://app.metricool.com/..."
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Metricool Channels (Optional)
              </label>
              <input
                type="text"
                maxLength={200}
                value={metricoolChannels}
                onChange={(e) => setMetricoolChannels(e.target.value)}
                placeholder="Instagram, LinkedIn, TikTok"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {services.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Service Package
                </label>
                <select
                  value={selectedServiceId}
                  onChange={(e) => handleServiceChange(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Custom Retainer</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} (
                      {billingCurrency === 'KES'
                        ? `KES ${s.priceKes.toLocaleString('en-KE')}`
                        : `$${s.priceUsd}`}{' '}
                      / {formatBillingCycleLabel(s.billingCycle)})
                    </option>
                  ))}
                </select>
              </div>
            )}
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
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Billing Cadence
              </label>
              <select
                value={billingCycle}
                onChange={(e) => setBillingCycle(e.target.value as BillingCycle)}
                className={inputClass}
              >
                <option value="monthly">Monthly</option>
                <option value="per_task">Per Task</option>
                <option value="per_hour">Per Hour</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Monthly Retainer (hrs)
              </label>
              <input
                type="number"
                min={0}
                max={10000}
                step="0.5"
                value={retainerHoursMonthly}
                onChange={(e) => setRetainerHoursMonthly(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Hours Logged
              </label>
              <input
                type="number"
                min={0}
                max={10000}
                step="0.25"
                value={hoursLoggedMonthly}
                onChange={(e) => setHoursLoggedMonthly(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Account Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as BusinessStatus)}
                className={inputClass}
              >
                <option value="Active">Active</option>
                <option value="Onboarding">Onboarding</option>
                <option value="Paused">Paused</option>
                <option value="Archived">Archived</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Scope &amp; Operational Notes
            </label>
            <textarea
              rows={3}
              maxLength={2000}
              value={summaryNotes}
              onChange={(e) => setSummaryNotes(e.target.value)}
              placeholder="Retainer scope, recurring cadences, communication preferences..."
              className={inputClass}
            />
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
              Automated Client Status Notifications
            </div>
            <div className="space-y-2">
              <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoNotifyOnProgress}
                  onChange={(e) => setAutoNotifyOnProgress(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-600 text-blue-700 focus:ring-blue-600"
                />
                <span>Send status update when task moves to In progress</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoNotifyOnFeedback}
                  onChange={(e) => setAutoNotifyOnFeedback(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-600 text-blue-700 focus:ring-blue-600"
                />
                <span>Send status update when task moves to Waiting</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoNotifyOnCompleted}
                  onChange={(e) => setAutoNotifyOnCompleted(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-600 text-blue-700 focus:ring-blue-600"
                />
                <span>Send status update when task moves to Completed</span>
              </label>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
            {initial && onDelete ? (
              <button
                type="button"
                onClick={async () => {
                  setSaving(true);
                  try {
                    await onDelete(initial);
                    onClose();
                  } finally {
                    setSaving(false);
                  }
                }}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/60 rounded-md transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Business
              </button>
            ) : (
              <div className="hidden sm:block" />
            )}

            <div className="flex flex-col-reverse sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md disabled:opacity-50"
              >
                {saving ? 'Saving...' : initial ? 'Save Changes' : 'Create Business'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

interface TaskModalProps {
  businesses: Business[];
  milestones: Milestone[];
  defaultBusinessId?: string;
  initial?: Task | null;
  prefillFromNeed?: ClientNeed | null;
  prefillTitle?: string;
  prefillDetails?: string;
  prefillDueDate?: string;
  onClose: () => void;
  onSave: (data: {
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
  }) => Promise<void>;
  onDelete?: (task: Task) => Promise<void>;
}

export function TaskModal({
  businesses,
  milestones,
  defaultBusinessId,
  initial,
  prefillFromNeed,
  prefillTitle,
  prefillDetails,
  prefillDueDate,
  onClose,
  onSave,
  onDelete,
}: TaskModalProps) {
  const [businessId, setBusinessId] = useState(
    initial?.businessId ?? prefillFromNeed?.businessId ?? defaultBusinessId ?? businesses[0]?.id ?? ''
  );
  const [title, setTitle] = useState(
    initial?.title ?? prefillFromNeed?.title ?? prefillTitle ?? ''
  );
  const [description, setDescription] = useState(
    initial?.description ?? prefillFromNeed?.details ?? prefillDetails ?? ''
  );
  const [status, setStatus] = useState<TaskStatus>(initial?.status ?? 'To Do');
  const [priority, setPriority] = useState<TaskPriority>(
    initial?.priority ??
      (prefillFromNeed?.urgency === 'Critical'
        ? 'Urgent'
        : prefillFromNeed?.urgency === 'Priority'
          ? 'High'
          : 'Medium')
  );
  const [category, setCategory] = useState(
    initial?.category ?? prefillFromNeed?.needType ?? 'Operations'
  );
  const [dueDate, setDueDate] = useState(
    initial?.dueDate ??
      prefillDueDate ??
      new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10)
  );
  const [estimatedHours, setEstimatedHours] = useState(String(initial?.estimatedHours ?? 2));
  const [loggedHours, setLoggedHours] = useState(String(initial?.loggedHours ?? 0));
  const [deliverableUrl, setDeliverableUrl] = useState(
    initial?.deliverableUrl ?? prefillFromNeed?.resourceLink ?? ''
  );
  const [milestoneId, setMilestoneId] = useState(initial?.milestoneId ?? '');
  const [saving, setSaving] = useState(false);

  const bizMilestones = milestones.filter((m) => m.businessId === businessId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessId || saving) return;
    setSaving(true);
    try {
      await onSave({
        businessId,
        title,
        description,
        status,
        priority,
        category,
        dueDate,
        estimatedHours: Number(estimatedHours) || 0,
        loggedHours: Number(loggedHours) || 0,
        deliverableUrl,
        milestoneId,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/75 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {initial
              ? 'Edit Task'
              : prefillFromNeed
                ? 'Convert Client Need to Task'
                : 'New Client Task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Client Business
              </label>
              <select
                required
                disabled={Boolean(initial)}
                value={businessId}
                onChange={(e) => {
                  setBusinessId(e.target.value);
                  setMilestoneId('');
                }}
                className={`${inputClass} disabled:bg-slate-100 dark:disabled:bg-slate-800/60`}
              >
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Project Milestone (Optional)
              </label>
              <select
                value={milestoneId}
                onChange={(e) => setMilestoneId(e.target.value)}
                className={inputClass}
              >
                <option value="">General Operations (Unassigned)</option>
                {bizMilestones.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Task Title
            </label>
            <input
              type="text"
              required
              maxLength={180}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Prepare monthly executive KPI briefing"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Description &amp; Checklist Notes
            </label>
            <textarea
              rows={3}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Steps, context, and deliverables expected..."
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className={inputClass}
              >
                <option value="To Do">To do</option>
                <option value="In Progress">In progress</option>
                <option value="Awaiting Feedback">Waiting</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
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
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Category
              </label>
              <input
                type="text"
                maxLength={60}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Operations"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Est. Hours
              </label>
              <input
                type="number"
                min={0}
                max={1000}
                step="0.25"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Logged Hours
              </label>
              <input
                type="number"
                min={0}
                max={1000}
                step="0.25"
                value={loggedHours}
                onChange={(e) => setLoggedHours(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Deliverable Link (Optional)
            </label>
            <input
              type="url"
              maxLength={500}
              value={deliverableUrl}
              onChange={(e) => setDeliverableUrl(e.target.value)}
              placeholder="https://docs.google.com/..."
              className={inputClass}
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
            {initial && onDelete ? (
              <button
                type="button"
                onClick={async () => {
                  setSaving(true);
                  try {
                    await onDelete(initial);
                    onClose();
                  } finally {
                    setSaving(false);
                  }
                }}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/60 rounded-md transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Task
              </button>
            ) : (
              <div className="hidden sm:block" />
            )}

            <div className="flex flex-col-reverse sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md disabled:opacity-50"
              >
                {saving ? 'Saving...' : initial ? 'Save Task' : 'Create Task'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

interface MilestoneModalProps {
  businesses: Business[];
  defaultBusinessId?: string;
  initial?: Milestone | null;
  onClose: () => void;
  onSave: (data: {
    businessId: string;
    title: string;
    description: string;
    startDate: string;
    targetDate: string;
    status: MilestoneStatus;
  }) => Promise<void>;
  onDelete?: (milestone: Milestone) => Promise<void>;
}

export function MilestoneModal({
  businesses,
  defaultBusinessId,
  initial,
  onClose,
  onSave,
  onDelete,
}: MilestoneModalProps) {
  const [businessId, setBusinessId] = useState(
    initial?.businessId ?? defaultBusinessId ?? businesses[0]?.id ?? ''
  );
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [startDate, setStartDate] = useState(
    initial?.startDate ?? new Date().toISOString().slice(0, 10)
  );
  const [targetDate, setTargetDate] = useState(
    initial?.targetDate ?? new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 10)
  );
  const [status, setStatus] = useState<MilestoneStatus>(initial?.status ?? 'Planned');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessId || saving) return;
    setSaving(true);
    try {
      await onSave({
        businessId,
        title,
        description,
        startDate,
        targetDate,
        status,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/75 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {initial ? 'Edit Project Milestone' : 'New Project Milestone'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Client Business
            </label>
            <select
              required
              disabled={Boolean(initial)}
              value={businessId}
              onChange={(e) => setBusinessId(e.target.value)}
              className={`${inputClass} disabled:bg-slate-100 dark:disabled:bg-slate-800/60`}
            >
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Milestone Title
            </label>
            <input
              type="text"
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Q1 Brand & Operations Rollout"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Outcome Summary
            </label>
            <textarea
              rows={3}
              maxLength={1500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Key deliverables and target outcome..."
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Target Date
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as MilestoneStatus)}
                className={inputClass}
              >
                <option value="Planned">Planned</option>
                <option value="In Progress">In progress</option>
                <option value="At Risk">At Risk</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
            {initial && onDelete ? (
              <button
                type="button"
                onClick={async () => {
                  setSaving(true);
                  try {
                    await onDelete(initial);
                    onClose();
                  } finally {
                    setSaving(false);
                  }
                }}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/60 rounded-md"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            ) : (
              <div className="hidden sm:block" />
            )}
            <div className="flex flex-col-reverse sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md disabled:opacity-50"
              >
                {saving ? 'Saving...' : initial ? 'Save Milestone' : 'Create Milestone'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

interface NeedModalProps {
  businesses: Business[];
  defaultBusinessId?: string;
  prefillTitle?: string;
  prefillDetails?: string;
  onClose: () => void;
  onSave: (data: {
    businessId: string;
    title: string;
    details: string;
    needType: NeedType;
    urgency: NeedUrgency;
    resourceLink: string;
  }) => Promise<void>;
}

export function NeedModal({
  businesses,
  defaultBusinessId,
  prefillTitle,
  prefillDetails,
  onClose,
  onSave,
}: NeedModalProps) {
  const [businessId, setBusinessId] = useState(
    defaultBusinessId ?? businesses[0]?.id ?? ''
  );
  const [title, setTitle] = useState(prefillTitle ?? '');
  const [details, setDetails] = useState(prefillDetails ?? '');
  const [needType, setNeedType] = useState<NeedType>('Request');
  const [urgency, setUrgency] = useState<NeedUrgency>('Normal');
  const [resourceLink, setResourceLink] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessId || saving) return;
    setSaving(true);
    try {
      await onSave({
        businessId,
        title,
        details,
        needType,
        urgency,
        resourceLink,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/75 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Log Client Need / Requirement
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Client Business
            </label>
            <select
              required
              value={businessId}
              onChange={(e) => setBusinessId(e.target.value)}
              className={inputClass}
            >
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Need Summary
            </label>
            <input
              type="text"
              required
              maxLength={180}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Weekly Monday invoice reconciliation SOP"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Type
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
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as NeedUrgency)}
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
              Details &amp; Instructions
            </label>
            <textarea
              rows={3}
              maxLength={2000}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Tools involved, login notes, or cadence details..."
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Resource / Doc Link (Optional)
            </label>
            <input
              type="url"
              maxLength={500}
              value={resourceLink}
              onChange={(e) => setResourceLink(e.target.value)}
              placeholder="https://..."
              className={inputClass}
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Need'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface NotificationPreviewModalProps {
  notification: StatusNotification;
  onSendViaGmail?: (notification: StatusNotification) => void;
  onClose: () => void;
}

export function NotificationPreviewModal({
  notification,
  onSendViaGmail,
  onClose,
}: NotificationPreviewModalProps) {
  const mailtoHref = `mailto:${encodeURIComponent(notification.clientEmail)}?subject=${encodeURIComponent(notification.subject)}&body=${encodeURIComponent(notification.messageBody)}`;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/75 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Automated Status Update
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {notification.businessName} · To {notification.clientEmail}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 pb-3 border-b border-slate-200 dark:border-slate-800">
            <DeliveryChannelText mode={notification.deliveryMode} />
            <span>
              {formatTaskStatusLabel(notification.previousStatus)} →{' '}
              {formatTaskStatusLabel(notification.newStatus)}
            </span>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Subject
            </div>
            <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
              {notification.subject}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Message Body
            </div>
            <div className="mt-1.5 p-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-800 dark:text-slate-200 whitespace-pre-line leading-relaxed">
              {notification.messageBody}
            </div>
          </div>

          <div className="text-xs text-slate-500 dark:text-slate-400">
            Delivery note: {notification.deliveryDetail}
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
              {onSendViaGmail && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSendViaGmail(notification);
                  }}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" />
                  Send via Gmail
                </button>
              )}
              <a
                href={mailtoHref}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors"
              >
                <Mail className="w-3.5 h-3.5" />
                Open in Mail App
              </a>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 dark:hover:bg-slate-600 rounded-md"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface DeliverWorkModalProps {
  task: Task;
  business?: Business;
  gmailConnected: boolean;
  onClose: () => void;
  onDeliver: (payload: {
    task: Task;
    nextStatus: 'Awaiting Feedback' | 'Completed';
    deliverableUrl: string;
    attachmentLabel: string;
    deliveryNote: string;
    sendViaGmail: boolean;
  }) => Promise<void>;
}

export function DeliverWorkModal({
  task,
  business,
  gmailConnected,
  onClose,
  onDeliver,
}: DeliverWorkModalProps) {
  const [nextStatus, setNextStatus] = useState<'Awaiting Feedback' | 'Completed'>(
    task.status === 'Completed' ? 'Completed' : 'Awaiting Feedback'
  );
  const [deliverableUrl, setDeliverableUrl] = useState(task.deliverableUrl ?? '');
  const [attachmentLabel, setAttachmentLabel] = useState(task.title);
  const [deliveryNote, setDeliveryNote] = useState(
    `Hi ${business?.clientName || 'there'},\n\nWork for "${task.title}" is ready. Please review the attached deliverable and let me know if you need any adjustments.`
  );
  const [sendViaGmail, setSendViaGmail] = useState(gmailConnected);
  const [saving, setSaving] = useState(false);

  const inputClass =
    'w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deliveryNote.trim() || saving) return;
    setSaving(true);
    try {
      await onDeliver({
        task,
        nextStatus,
        deliverableUrl,
        attachmentLabel,
        deliveryNote,
        sendViaGmail,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/75 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Deliver Work to Client
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {task.businessName} · {business?.clientEmail || task.clientEmail}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          <div className="p-3 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-md">
            <div className="text-xs text-slate-500 dark:text-slate-400">Delivering Task</div>
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
              {task.title}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Delivery Stage
            </label>
            <select
              value={nextStatus}
              onChange={(e) =>
                setNextStatus(e.target.value as 'Awaiting Feedback' | 'Completed')
              }
              className={inputClass}
            >
              <option value="Awaiting Feedback">
                Waiting (Request Client Sign-off)
              </option>
              <option value="Completed">
                Completed (Final Delivery)
              </option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Deliverable URL / File Link
              </label>
              <input
                type="url"
                maxLength={500}
                value={deliverableUrl}
                onChange={(e) => setDeliverableUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Deliverable Label
              </label>
              <input
                type="text"
                maxLength={140}
                value={attachmentLabel}
                onChange={(e) => setAttachmentLabel(e.target.value)}
                placeholder="Final Deliverable Pack"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Handover Message to Client
            </label>
            <textarea
              rows={4}
              required
              maxLength={3000}
              value={deliveryNote}
              onChange={(e) => setDeliveryNote(e.target.value)}
              className={inputClass}
            />
          </div>

          {gmailConnected && (
            <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={sendViaGmail}
                onChange={(e) => setSendViaGmail(e.target.checked)}
                className="rounded border-slate-300 dark:border-slate-600 text-blue-700 focus:ring-blue-600"
              />
              <span>Also prepare &amp; send handover email via Gmail</span>
            </label>
          )}

          {(() => {
            const waUrl = business
              ? buildWhatsappUrl(
                  business.clientWhatsapp,
                  buildWhatsappDeliverableMessage(
                    business,
                    attachmentLabel || task.title,
                    deliveryNote,
                    deliverableUrl,
                    'Deskline Operations'
                  )
                )
              : null;
            return (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2">
                {waUrl ? (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-md whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Send on WhatsApp
                  </a>
                ) : (
                  <div className="hidden sm:block" />
                )}
                <div className="flex flex-col-reverse sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md disabled:opacity-50"
                  >
                    <PackageCheck className="w-3.5 h-3.5" />
                    {saving ? 'Delivering...' : 'Deliver to Client Portal'}
                  </button>
                </div>
              </div>
            );
          })()}
        </form>
      </div>
    </div>
  );
}
