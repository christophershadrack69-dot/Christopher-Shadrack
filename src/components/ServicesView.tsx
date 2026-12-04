import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Edit3,
  Layers,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  formatBillingCycleLabel,
  formatCurrencyAmount,
  type BillingCycle,
  type ServicePackage,
  type ServiceTier,
} from '../types';

interface ServicesViewProps {
  services: ServicePackage[];
  userEmailByUid?: Record<string, string>;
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
      isPopular?: boolean;
    },
    editing?: ServicePackage | null
  ) => Promise<void>;
  onArchiveService: (service: ServicePackage) => Promise<void>;
  onDeleteService: (service: ServicePackage) => Promise<void>;
}

export function ServicesView({
  services,
  userEmailByUid,
  onSeedDefaults,
  onSaveService,
  onArchiveService,
  onDeleteService,
}: ServicesViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ServicePackage | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState<ServicePackage | null>(null);
  const [archiving, setArchiving] = useState(false);

  const duplicateTierGroups = useMemo(() => {
    const tierOrder: ServiceTier[] = ['Basic', 'Standard', 'Premium', 'Custom'];
    const byTier = new Map<ServiceTier, ServicePackage[]>();

    for (const svc of services) {
      const list = byTier.get(svc.tier) ?? [];
      list.push(svc);
      byTier.set(svc.tier, list);
    }

    return tierOrder
      .map((tier) => ({
        tier,
        records: byTier.get(tier) ?? [],
        activeCount: (byTier.get(tier) ?? []).filter((s) => s.isActive).length,
      }))
      .filter((group) => group.activeCount > 1);
  }, [services]);

  const resolveOwnerEmail = (ownerId: string): string =>
    userEmailByUid?.[ownerId] || ownerId;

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
        <div className="space-y-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Service Packages &amp; Pricing Tiers
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Offer Basic, Standard, Premium, or custom packages billed monthly, per task, or per hour in KES (M-Pesa) or USD (Card / Bank Transfer). Clients select from your active packages when registering.
            </p>
          </div>
          <p className="text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 rounded-md px-3 py-1.5 inline-block font-mono tabular-nums">
            Additional hours rate: KES 2,000 / USD 15 per extra hour
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 shrink-0 w-full sm:w-auto">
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
            {seeding
              ? 'Syncing...'
              : services.length === 0
                ? 'Load Basic / Standard / Premium'
                : 'Sync Basic / Standard / Premium'}
          </button>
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

      {duplicateTierGroups.length > 0 && (
        <section
          aria-label="Duplicate service packages notice"
          className="bg-amber-50/80 dark:bg-amber-950/30 border border-amber-300/80 dark:border-amber-800/70 rounded-lg p-5 space-y-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-amber-950 dark:text-amber-100">
                Duplicate Active Service Packages Found
              </h3>
              <p className="mt-1 text-xs text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                Multiple active packages share the same tier. Archive extra copies below to mark them inactive (Hidden) without deleting any records.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {duplicateTierGroups.map((group) => (
              <div
                key={group.tier}
                className="bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-slate-800 rounded-md overflow-hidden"
              >
                <div className="px-4 py-2 bg-amber-100/60 dark:bg-slate-800/80 border-b border-amber-200/70 dark:border-slate-700 flex items-center justify-between gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  <span>
                    {group.tier} Tier ({group.activeCount} active)
                  </span>
                  <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                    {group.records.length} total records
                  </span>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {group.records.map((svc) => (
                    <div
                      key={svc.id}
                      className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {svc.name}
                          </span>
                          <span className="px-1.5 py-0.5 text-[11px] font-medium rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {svc.tier}
                          </span>
                          <span
                            className={
                              svc.isActive
                                ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                                : 'text-slate-500 dark:text-slate-400'
                            }
                          >
                            {svc.isActive ? 'Active' : 'Archived (Hidden)'}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600 dark:text-slate-400">
                          <span className="break-all">
                            Owner:{' '}
                            <span className="font-medium text-slate-800 dark:text-slate-200">
                              {resolveOwnerEmail(svc.ownerId)}
                            </span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums font-medium text-slate-800 dark:text-slate-200">
                            {formatCurrencyAmount(svc.priceKes, 'KES')} /{' '}
                            {formatCurrencyAmount(svc.priceUsd, 'USD')}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            ID: {svc.id}
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {svc.isActive ? (
                          <button
                            type="button"
                            onClick={() => setArchiveTarget(svc)}
                            className="w-full sm:w-auto min-h-[38px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/60 rounded-md transition-colors whitespace-nowrap"
                          >
                            <Archive className="w-3.5 h-3.5" />
                            Archive
                          </button>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 rounded-md">
                            Archived
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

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
            const isPopularPkg = svc.isPopular ?? svc.tier === 'Standard';

            return (
              <article
                key={svc.id}
                className={`bg-white dark:bg-slate-900 border rounded-lg p-6 flex flex-col justify-between gap-5 ${
                  isPopularPkg
                    ? 'border-blue-600 dark:border-blue-500 ring-1 ring-blue-600/20'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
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
                        {isPopularPkg && (
                          <span className="px-2 py-0.5 text-[11px] font-semibold bg-blue-600 text-white rounded">
                            Most popular
                          </span>
                        )}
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
                      <span className="text-xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                        {formatCurrencyAmount(svc.priceKes, 'KES')} /{' '}
                        {formatCurrencyAmount(svc.priceUsd, 'USD')}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        per {svc.billingCycle === 'monthly' ? 'month' : formatBillingCycleLabel(svc.billingCycle)}
                      </span>
                    </div>
                    <div className="mt-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 font-mono tabular-nums">
                      Included hours: {svc.includedHoursMonthly}h / month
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
                          isPopular: isPopularPkg,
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

      {archiveTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-md w-full p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Archive className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Archive Duplicate Package?
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    This sets the package inactive (Hidden) so it will not appear on the landing page or client plan picker. Nothing is deleted.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={archiving}
                onClick={() => setArchiveTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-md p-3 space-y-1 text-xs">
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                {archiveTarget.name} ({archiveTarget.tier} Tier)
              </div>
              <div className="text-slate-600 dark:text-slate-300 break-all">
                Owner: {resolveOwnerEmail(archiveTarget.ownerId)}
              </div>
              <div className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
                Price: {formatCurrencyAmount(archiveTarget.priceKes, 'KES')} /{' '}
                {formatCurrencyAmount(archiveTarget.priceUsd, 'USD')}
              </div>
              <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                ID: {archiveTarget.id}
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={archiving}
                onClick={() => setArchiveTarget(null)}
                className="w-full sm:w-auto min-h-[40px] sm:min-h-0 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={archiving}
                onClick={async () => {
                  if (!archiveTarget || archiving) return;
                  setArchiving(true);
                  try {
                    await onArchiveService(archiveTarget);
                    setArchiveTarget(null);
                  } finally {
                    setArchiving(false);
                  }
                }}
                className="w-full sm:w-auto min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-md disabled:opacity-50"
              >
                <Archive className="w-3.5 h-3.5" />
                {archiving ? 'Archiving...' : 'Confirm Archive'}
              </button>
            </div>
          </div>
        </div>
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
    isPopular?: boolean;
  }) => Promise<void>;
  onDelete?: () => Promise<void>;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [tier, setTier] = useState<ServiceTier>(initial?.tier ?? 'Basic');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [features, setFeatures] = useState(initial?.features ?? '');
  const [priceUsd, setPriceUsd] = useState(String(initial?.priceUsd ?? 140));
  const [priceKes, setPriceKes] = useState(String(initial?.priceKes ?? 18000));
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(
    initial?.billingCycle ?? 'monthly'
  );
  const [includedHoursMonthly, setIncludedHoursMonthly] = useState(
    String(initial?.includedHoursMonthly ?? 10)
  );
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [isPopular, setIsPopular] = useState(
    initial?.isPopular ?? initial?.tier === 'Standard'
  );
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
        isPopular,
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
            <div className="space-y-2 pt-3">
              <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-600 text-blue-700 focus:ring-blue-600"
                />
                <span>Visible to registering clients</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPopular}
                  onChange={(e) => setIsPopular(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-600 text-blue-700 focus:ring-blue-600"
                />
                <span>Mark as Most popular</span>
              </label>
            </div>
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
