import { Building2, Mail, MessageCircle, Phone, Trash2, User, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  BLUEPRINT_LIMITS,
  clampNumber,
  formatBillingCycleLabel,
  normalizeEmail,
  sanitizeText,
  type BillingCycle,
  type Business,
  type BusinessStatus,
  type CurrencyCode,
  type MetricoolStatus,
  type ServicePackage,
} from '../types';
import { Avatar } from './Avatar';

export interface EditClientFormData {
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
  selectedServiceId: string;
  selectedServiceName: string;
  billingCycle: BillingCycle;
  billingCurrency: CurrencyCode;
}

interface EditClientModalProps {
  business: Business;
  services?: ServicePackage[];
  defaultVaWhatsapp?: string;
  onClose: () => void;
  onSave: (business: Business, data: EditClientFormData) => Promise<void>;
  onDelete?: (business: Business) => Promise<void>;
}

const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function EditClientModal({
  business,
  services = [],
  defaultVaWhatsapp = '',
  onClose,
  onSave,
  onDelete,
}: EditClientModalProps) {
  const [clientName, setClientName] = useState(business.clientName ?? '');
  const [clientEmail, setClientEmail] = useState(business.clientEmail ?? '');
  const [clientWhatsapp, setClientWhatsapp] = useState(
    business.clientWhatsapp ?? ''
  );
  const [vaWhatsapp, setVaWhatsapp] = useState(business.vaWhatsapp ?? '');
  const [metricoolUrl, setMetricoolUrl] = useState(business.metricoolUrl ?? '');
  const [metricoolBrandName, setMetricoolBrandName] = useState(
    business.metricoolBrandName ?? ''
  );
  const [metricoolChannels, setMetricoolChannels] = useState(
    business.metricoolChannels ?? ''
  );
  const [metricoolStatus, setMetricoolStatus] = useState<MetricoolStatus>(
    business.metricoolStatus ?? 'Needs Setup'
  );
  const [name, setName] = useState(business.name ?? '');
  const [industry, setIndustry] = useState(business.industry ?? '');
  const [status, setStatus] = useState<BusinessStatus>(business.status ?? 'Active');
  const [selectedServiceId, setSelectedServiceId] = useState(
    business.selectedServiceId ?? ''
  );
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(
    business.billingCycle ?? 'monthly'
  );
  const [billingCurrency, setBillingCurrency] = useState<CurrencyCode>(
    business.billingCurrency ?? 'KES'
  );
  const [retainerHoursMonthly, setRetainerHoursMonthly] = useState(
    String(business.retainerHoursMonthly ?? 0)
  );
  const [hoursLoggedMonthly, setHoursLoggedMonthly] = useState(
    String(business.hoursLoggedMonthly ?? 0)
  );
  const [summaryNotes, setSummaryNotes] = useState(business.summaryNotes ?? '');
  const [saving, setSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, saving]);

  const handleServiceChange = (nextServiceId: string) => {
    setSelectedServiceId(nextServiceId);
    const svc = services.find((s) => s.id === nextServiceId);
    if (svc) {
      setBillingCycle(svc.billingCycle);
      setRetainerHoursMonthly(String(svc.includedHoursMonthly));
    }
  };

  const cleanBusinessName = sanitizeText(name, BLUEPRINT_LIMITS.nameMax);
  const cleanClientName = sanitizeText(clientName, BLUEPRINT_LIMITS.nameMax);
  const cleanClientEmail = normalizeEmail(clientEmail);
  const isArchivedLocked =
    business.status === 'Archived' && status === 'Archived';

  const identityChanged =
    cleanBusinessName !== business.name ||
    cleanClientName !== business.clientName ||
    cleanClientEmail !== business.clientEmail;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    if (!cleanClientName) {
      setErrorMessage('Primary client name is required.');
      return;
    }
    if (!EMAIL_REGEX.test(cleanClientEmail)) {
      setErrorMessage('Please enter a valid client email address.');
      return;
    }
    if (!cleanBusinessName) {
      setErrorMessage('Business name is required.');
      return;
    }

    setErrorMessage(null);
    setSaving(true);
    try {
      const svc = services.find((s) => s.id === selectedServiceId);
      const nextServiceName = svc
        ? svc.name
        : selectedServiceId
          ? business.selectedServiceName ?? ''
          : '';
      await onSave(business, {
        name: cleanBusinessName,
        industry: sanitizeText(industry, BLUEPRINT_LIMITS.industryMax),
        clientName: cleanClientName,
        clientEmail: cleanClientEmail,
        clientWhatsapp: sanitizeText(clientWhatsapp, BLUEPRINT_LIMITS.phoneMax),
        vaWhatsapp: sanitizeText(vaWhatsapp, BLUEPRINT_LIMITS.phoneMax),
        metricoolUrl: sanitizeText(metricoolUrl, BLUEPRINT_LIMITS.urlMax),
        metricoolBrandName: sanitizeText(
          metricoolBrandName,
          BLUEPRINT_LIMITS.nameMax
        ),
        metricoolChannels: sanitizeText(
          metricoolChannels,
          BLUEPRINT_LIMITS.channelsMax
        ),
        metricoolStatus,
        retainerHoursMonthly: clampNumber(Number(retainerHoursMonthly) || 0, 0, 10000),
        hoursLoggedMonthly: clampNumber(Number(hoursLoggedMonthly) || 0, 0, 10000),
        status,
        summaryNotes: sanitizeText(summaryNotes, BLUEPRINT_LIMITS.notesMax),
        selectedServiceId: sanitizeText(selectedServiceId, BLUEPRINT_LIMITS.idMax),
        selectedServiceName: sanitizeText(nextServiceName, BLUEPRINT_LIMITS.nameMax),
        billingCycle,
        billingCurrency,
      });
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to save client changes.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!onDelete || saving) return;
    setSaving(true);
    setErrorMessage(null);
    try {
      await onDelete(business);
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to delete client business.'
      );
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-60 disabled:cursor-not-allowed';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-client-modal-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 sticky top-0 bg-white dark:bg-slate-900 z-10">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar
              src={business.avatarUrl}
              name={cleanBusinessName || business.name}
              size="md"
            />
            <div className="min-w-0">
              <h2
                id="edit-client-modal-title"
                className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate"
              >
                Edit Client &amp; Business Details
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {business.name} · {business.clientEmail}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-6">
          {errorMessage && (
            <div className="px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 rounded-md">
              {errorMessage}
            </div>
          )}

          {business.status === 'Archived' && (
            <div className="px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-md leading-relaxed">
              This workspace is currently <strong>Archived</strong>. Change Account Status to <strong>Active</strong>, <strong>Onboarding</strong>, or <strong>Paused</strong> to update contact or business details.
            </div>
          )}

          {/* Section 1: Client Contact Details */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <User className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Client Contact Details</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="edit-client-contact-name"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Primary Contact Name
                </label>
                <input
                  id="edit-client-contact-name"
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.nameMax}
                  disabled={isArchivedLocked || saving}
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="e.g., Jane Doe"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="edit-client-contact-email"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Client Email (Portal &amp; Notifications)
                </label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="edit-client-contact-email"
                    type="email"
                    required
                    maxLength={BLUEPRINT_LIMITS.emailMax}
                    disabled={isArchivedLocked || saving}
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="client@company.com"
                    className={`${inputClass} pl-8`}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-client-whatsapp"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Client WhatsApp Number
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="edit-client-whatsapp"
                    type="tel"
                    maxLength={BLUEPRINT_LIMITS.phoneMax}
                    disabled={isArchivedLocked || saving}
                    value={clientWhatsapp}
                    onChange={(e) => setClientWhatsapp(e.target.value)}
                    placeholder="+254712345678"
                    className={`${inputClass} pl-8 font-mono tabular-nums`}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="edit-va-whatsapp"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    VA WhatsApp Shared on Portal
                  </label>
                  {defaultVaWhatsapp && vaWhatsapp !== defaultVaWhatsapp && !isArchivedLocked && (
                    <button
                      type="button"
                      onClick={() => setVaWhatsapp(defaultVaWhatsapp)}
                      className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
                    >
                      Use my #
                    </button>
                  )}
                </div>
                <div className="relative">
                  <MessageCircle className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="edit-va-whatsapp"
                    type="tel"
                    maxLength={BLUEPRINT_LIMITS.phoneMax}
                    disabled={isArchivedLocked || saving}
                    value={vaWhatsapp}
                    onChange={(e) => setVaWhatsapp(e.target.value)}
                    placeholder={defaultVaWhatsapp || '+254712345678'}
                    className={`${inputClass} pl-8 font-mono tabular-nums`}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Business Information */}
          <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <Building2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Business Information</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="edit-business-name"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Business Name
                </label>
                <input
                  id="edit-business-name"
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.nameMax}
                  disabled={isArchivedLocked || saving}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Savannah Roasters Ltd"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="edit-business-industry"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Industry
                </label>
                <input
                  id="edit-business-industry"
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.industryMax}
                  disabled={isArchivedLocked || saving}
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  placeholder="E-Commerce, SaaS, Consulting..."
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="edit-business-status"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Account Status
                </label>
                <select
                  id="edit-business-status"
                  disabled={saving}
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

              <div>
                <label
                  htmlFor="edit-business-currency"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Billing Currency
                </label>
                <select
                  id="edit-business-currency"
                  disabled={isArchivedLocked || saving}
                  value={billingCurrency}
                  onChange={(e) => setBillingCurrency(e.target.value as CurrencyCode)}
                  className={inputClass}
                >
                  <option value="KES">KES (M-Pesa)</option>
                  <option value="USD">USD (Card / Bank Transfer)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="edit-business-billing"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Billing Cadence
                </label>
                <select
                  id="edit-business-billing"
                  disabled={isArchivedLocked || saving}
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

            {services.length > 0 && (
              <div>
                <label
                  htmlFor="edit-business-service"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Service Package
                </label>
                <select
                  id="edit-business-service"
                  disabled={isArchivedLocked || saving}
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="edit-business-retainer"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Monthly Retainer (hrs)
                </label>
                <input
                  id="edit-business-retainer"
                  type="number"
                  min={0}
                  max={10000}
                  step="0.5"
                  disabled={isArchivedLocked || saving}
                  value={retainerHoursMonthly}
                  onChange={(e) => setRetainerHoursMonthly(e.target.value)}
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label
                  htmlFor="edit-business-hours-logged"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Hours Logged This Month
                </label>
                <input
                  id="edit-business-hours-logged"
                  type="number"
                  min={0}
                  max={10000}
                  step="0.25"
                  disabled={isArchivedLocked || saving}
                  value={hoursLoggedMonthly}
                  onChange={(e) => setHoursLoggedMonthly(e.target.value)}
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="edit-business-notes"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Scope &amp; Operational Notes
              </label>
              <textarea
                id="edit-business-notes"
                rows={3}
                maxLength={BLUEPRINT_LIMITS.notesMax}
                disabled={isArchivedLocked || saving}
                value={summaryNotes}
                onChange={(e) => setSummaryNotes(e.target.value)}
                placeholder="Retainer scope, recurring cadences, communication preferences..."
                className={inputClass}
              />
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Metricool Social &amp; Analytics Link
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="edit-metricool-brand"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Metricool Brand Name
                  </label>
                  <input
                    id="edit-metricool-brand"
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.nameMax}
                    disabled={isArchivedLocked || saving}
                    value={metricoolBrandName}
                    onChange={(e) => setMetricoolBrandName(e.target.value)}
                    placeholder="Brand name in Metricool"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label
                    htmlFor="edit-metricool-status"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Metricool Status
                  </label>
                  <select
                    id="edit-metricool-status"
                    disabled={isArchivedLocked || saving}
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
                  <label
                    htmlFor="edit-metricool-url"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Metricool Brand / Report URL
                  </label>
                  <input
                    id="edit-metricool-url"
                    type="url"
                    maxLength={BLUEPRINT_LIMITS.urlMax}
                    disabled={isArchivedLocked || saving}
                    value={metricoolUrl}
                    onChange={(e) => setMetricoolUrl(e.target.value)}
                    placeholder="https://app.metricool.com/..."
                    className={inputClass}
                  />
                </div>
                <div>
                  <label
                    htmlFor="edit-metricool-channels"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Social Channels
                  </label>
                  <input
                    id="edit-metricool-channels"
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.channelsMax}
                    disabled={isArchivedLocked || saving}
                    value={metricoolChannels}
                    onChange={(e) => setMetricoolChannels(e.target.value)}
                    placeholder="Instagram, LinkedIn, TikTok"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            {identityChanged && !isArchivedLocked && (
              <div className="px-3 py-2 text-xs text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 rounded-md">
                Changes to the business name, contact name, or email will automatically sync across existing tasks, appointments, payments, notifications, and messages.
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
            {onDelete ? (
              confirmingDelete ? (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-medium text-red-700 dark:text-red-400">
                    Delete this client?
                  </span>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleDelete}
                    className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors disabled:opacity-50"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setConfirmingDelete(false)}
                    className="px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors"
                  >
                    Keep
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setConfirmingDelete(true)}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/60 rounded-md transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Client
                </button>
              )
            ) : (
              <div className="hidden sm:block" />
            )}

            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2 w-full sm:w-auto">
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors disabled:opacity-50"
              >
                {saving ? 'Saving Changes...' : 'Save Client Details'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
