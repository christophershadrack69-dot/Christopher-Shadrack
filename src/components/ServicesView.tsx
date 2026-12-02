import { CheckCircle2, Edit3, Layers, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import {
  formatBillingCycleLabel,
  formatCurrencyAmount,
  type BillingCycle,
  type ServicePackage,
  type ServiceTier,
} from '../types';

interface ServicesViewProps {
  services: ServicePackage[];
  onSeedDefaults: () => Promise<void>;
  onSaveService: (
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
    },
    editing?: ServicePackage | null
  ) => Promise<void>;
  onDeleteService: (service: ServicePackage) => Promise<void>;
}

export function ServicesView({
  services,
  onSeedDefaults,
  onSaveService,
  onDeleteService,
}: ServicesViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ServicePackage | null>(null);
  const [seeding, setSeeding] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (svc: ServicePackage) => {
    setEditing(svc);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Service Packages & Pricing Tiers
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Offer Basic, Standard, Premium, or custom packages billed monthly, per task, or per hour in USD or KES (M-Pesa ready). Clients select from your active packages when registering.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 shrink-0 w-full sm:w-auto">
          {services.length === 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={async () => {
                setSeeding(true);
                try {
                  await onSeedDefaults();
                } finally {
                  setSeeding(false);
                }
              }}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              {seeding ? 'Publishing...' : 'Load Basic / Standard / Premium'}
            </button>
          )}
          <button
            type="button"
            onClick={openCreate}
            className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            New Service Package
          </button>
        </div>
      </section>

      {services.length === 0 ? (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-12 text-center">
          <Layers className="w-9 h-9 text-slate-400 dark:text-slate-500 mx-auto" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
            No Service Packages Configured
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Publish the default Basic, Standard, and Premium virtual assistant packages or create your own pricing tiers.
          </p>
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {services.map((svc) => {
            const featureLines = svc.features
              .split('\n')
              .map((line) => line.trim())
              .filter(Boolean);

            return (
              <article
                key={svc.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>{svc.tier} Tier</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            svc.isActive
                              ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                              : 'text-slate-500 dark:text-slate-400'
                          }
                        >
                          {svc.isActive ? 'Active' : 'Hidden'}
                        </span>
                      </div>
                      <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">
                        {svc.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(svc)}
                        className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors"
                        aria-label={`Edit ${svc.name}`}
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="border-t border-b border-slate-100 dark:border-slate-800 py-3.5">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                        {formatCurrencyAmount(svc.priceUsd, 'USD')}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        / {formatBillingCycleLabel(svc.billingCycle)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                      <span>{formatCurrencyAmount(svc.priceKes, 'KES')} (M-Pesa)</span>
                      <span aria-hidden="true">·</span>
                      <span>{svc.includedHoursMonthly}h retainer</span>
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {svc.description}
                  </p>

                  {featureLines.length > 0 && (
                    <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                      {featureLines.map((line, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 mt-0.5 shrink-0" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onSaveService(
                        {
                          name: svc.name,
                          tier: svc.tier,
                          description: svc.description,
                          features: svc.features,
                          priceUsd: svc.priceUsd,
                          priceKes: svc.priceKes,
                          billingCycle: svc.billingCycle,
                          includedHoursMonthly: svc.includedHoursMonthly,
                          isActive: !svc.isActive,
                        },
                        svc
                      )
                    }
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center sm:justify-start text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                  >
                    {svc.isActive ? 'Hide from Client Catalog' : 'Activate Package'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(svc)}
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
                  >
                    Configure
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {modalOpen && (
        <ServicePackageModal
          initial={editing}
          onClose={() => {
            setModalOpen(false);
            setEditing(null);
          }}
          onSave={(payload) => onSaveService(payload, editing)}
          onDelete={editing ? () => onDeleteService(editing) : undefined}
        />
      )}
    </div>
  );
}

function ServicePackageModal({
  initial,
  onClose,
  onSave,
  onDelete,
}: {
  initial?: ServicePackage | null;
  onClose: () => void;
  onSave: (data: {
    name: string;
    tier: ServiceTier;
    description: string;
    features: string;
    priceUsd: number;
    priceKes: number;
    billingCycle: BillingCycle;
    includedHoursMonthly: number;
    isActive: boolean;
  }) => Promise<void>;
  onDelete?: () => Promise<void>;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [tier, setTier] = useState<ServiceTier>(initial?.tier ?? 'Basic');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [features, setFeatures] = useState(initial?.features ?? '');
  const [priceUsd, setPriceUsd] = useState(String(initial?.priceUsd ?? 290));
  const [priceKes, setPriceKes] = useState(String(initial?.priceKes ?? 37500));
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(
    initial?.billingCycle ?? 'monthly'
  );
  const [includedHoursMonthly, setIncludedHoursMonthly] = useState(
    String(initial?.includedHoursMonthly ?? 15)
  );
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await onSave({
        name,
        tier,
        description,
        features,
        priceUsd: Number(priceUsd) || 0,
        priceKes: Number(priceKes) || 0,
        billingCycle,
        includedHoursMonthly: Number(includedHoursMonthly) || 0,
        isActive,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/75 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {initial ? 'Edit Service Package' : 'New Service Package'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Package Name
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Standard Retainer"
                className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Package Tier
              </label>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value as ServiceTier)}
                className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="Basic">Basic</option>
                <option value="Standard">Standard</option>
                <option value="Premium">Premium</option>
                <option value="Custom">Custom</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Price (USD)
              </label>
              <input
                type="number"
                min={0}
                max={100000}
                step="1"
                value={priceUsd}
                onChange={(e) => setPriceUsd(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Price (KES / M-Pesa)
              </label>
              <input
                type="number"
                min={0}
                max={15000000}
                step="50"
                value={priceKes}
                onChange={(e) => setPriceKes(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Billing Model
              </label>
              <select
                value={billingCycle}
                onChange={(e) => setBillingCycle(e.target.value as BillingCycle)}
                className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="monthly">Monthly</option>
                <option value="per_task">Per Task</option>
                <option value="per_hour">Per Hour</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Included Hours / Month
              </label>
              <input
                type="number"
                min={0}
                max={1000}
                step="1"
                value={includedHoursMonthly}
                onChange={(e) => setIncludedHoursMonthly(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 pt-4 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded border-slate-300 dark:border-slate-600 text-blue-700 focus:ring-blue-600"
              />
              <span>Visible to registering clients</span>
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Summary Description
            </label>
            <textarea
              rows={2}
              maxLength={1500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Email management, customer service, weekly reports..."
              className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Included Services (One per line)
            </label>
            <textarea
              rows={3}
              maxLength={1500}
              value={features}
              onChange={(e) => setFeatures(e.target.value)}
              placeholder={'Email inbox triage\nCalendar scheduling\nWeekly KPI digest'}
              className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5">
            {initial && onDelete ? (
              <button
                type="button"
                onClick={async () => {
                  setSaving(true);
                  try {
                    await onDelete();
                    onClose();
                  } finally {
                    setSaving(false);
                  }
                }}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-md"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Package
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
                {saving ? 'Saving...' : initial ? 'Save Package' : 'Create Package'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
