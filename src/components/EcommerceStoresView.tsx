import {
  CheckCircle2,
  ExternalLink,
  Layers,
  Package,
  Plus,
  RefreshCw,
  ShoppingBag,
  ShoppingCart,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  fetchShopifyOverview,
  fetchWooCommerceOverview,
  getEcommerceConfigStatus,
  type EcommerceConfigStatus,
  type EcommerceOverviewResult,
} from '../lib/ecommerce';
import type {
  Business,
  EcommercePlatform,
  EcommerceStore,
  EcommerceStoreStatus,
} from '../types';

interface EcommerceStoresViewProps {
  businesses: Business[];
  stores: EcommerceStore[];
  lockedBusinessId?: string;
  onSaveStore: (data: {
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
  }) => Promise<void>;
  onDeleteStore: (store: EcommerceStore) => Promise<void>;
  onCreateStoreTask?: (store: EcommerceStore) => void;
}

export function EcommerceStoresView({
  businesses,
  stores,
  lockedBusinessId,
  onSaveStore,
  onDeleteStore,
  onCreateStoreTask,
}: EcommerceStoresViewProps) {
  const [platformFilter, setPlatformFilter] = useState<'all' | EcommercePlatform>('all');
  const [businessFilter, setBusinessFilter] = useState<string>(lockedBusinessId || 'all');
  const [configStatus, setConfigStatus] = useState<EcommerceConfigStatus | null>(null);
  const [syncingStoreId, setSyncingStoreId] = useState<string | null>(null);
  const [syncResults, setSyncResults] = useState<Record<string, EcommerceOverviewResult>>({});
  const [syncError, setSyncError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStore, setEditingStore] = useState<EcommerceStore | null>(null);
  const [formBusinessId, setFormBusinessId] = useState<string>(
    lockedBusinessId || businesses[0]?.id || ''
  );
  const [formPlatform, setFormPlatform] = useState<EcommercePlatform>('woocommerce');
  const [formStoreName, setFormStoreName] = useState('');
  const [formStoreUrl, setFormStoreUrl] = useState('');
  const [formAdminEmail, setFormAdminEmail] = useState('');
  const [formStatus, setFormStatus] = useState<EcommerceStoreStatus>('Connected');
  const [formCurrency, setFormCurrency] = useState('USD');
  const [formOrdersTarget, setFormOrdersTarget] = useState('120');
  const [formNotes, setFormNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (lockedBusinessId) {
      setBusinessFilter(lockedBusinessId);
    }
  }, [lockedBusinessId]);

  useEffect(() => {
    let active = true;
    getEcommerceConfigStatus()
      .then((res) => {
        if (active) setConfigStatus(res);
      })
      .catch(() => {
        // Ignore silent status probe error when unauthenticated
      });
    return () => {
      active = false;
    };
  }, []);

  const scopedStores = useMemo(() => {
    const activeBiz = lockedBusinessId || businessFilter;
    return stores.filter((store) => {
      if (activeBiz !== 'all' && store.businessId !== activeBiz) return false;
      if (platformFilter !== 'all' && store.platform !== platformFilter) return false;
      return true;
    });
  }, [stores, lockedBusinessId, businessFilter, platformFilter]);

  const stats = useMemo(() => {
    const base = lockedBusinessId
      ? stores.filter((s) => s.businessId === lockedBusinessId)
      : stores;
    return {
      total: base.length,
      woo: base.filter((s) => s.platform === 'woocommerce').length,
      shopify: base.filter((s) => s.platform === 'shopify').length,
      connected: base.filter((s) => s.status === 'Connected').length,
    };
  }, [stores, lockedBusinessId]);

  const openAddModal = (defaultPlatform: EcommercePlatform = 'woocommerce') => {
    const defaultBizId = lockedBusinessId || (businessFilter !== 'all' ? businessFilter : businesses[0]?.id || '');
    const matchedBiz = businesses.find((b) => b.id === defaultBizId);
    setEditingStore(null);
    setFormBusinessId(defaultBizId);
    setFormPlatform(defaultPlatform);
    setFormStoreName('');
    setFormStoreUrl('');
    setFormAdminEmail(matchedBiz?.clientEmail || '');
    setFormStatus('Connected');
    setFormCurrency('USD');
    setFormOrdersTarget('120');
    setFormNotes('');
    setModalOpen(true);
  };

  const openEditModal = (store: EcommerceStore) => {
    setEditingStore(store);
    setFormBusinessId(store.businessId);
    setFormPlatform(store.platform);
    setFormStoreName(store.storeName);
    setFormStoreUrl(store.storeUrl);
    setFormAdminEmail(store.adminEmail || '');
    setFormStatus(store.status);
    setFormCurrency(store.currency || 'USD');
    setFormOrdersTarget(String(store.monthlyOrdersTarget ?? 0));
    setFormNotes(store.notes || '');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formBusinessId || !formStoreName.trim() || !formStoreUrl.trim() || saving) return;
    setSaving(true);
    try {
      await onSaveStore({
        id: editingStore?.id,
        businessId: formBusinessId,
        platform: formPlatform,
        storeName: formStoreName.trim(),
        storeUrl: formStoreUrl.trim(),
        adminEmail: formAdminEmail.trim(),
        status: formStatus,
        currency: formCurrency.trim().toUpperCase() || 'USD',
        monthlyOrdersTarget: Math.max(0, Number(formOrdersTarget) || 0),
        notes: formNotes.trim(),
        lastSyncAt: editingStore?.lastSyncAt,
        lastSyncSummary: editingStore?.lastSyncSummary,
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleSyncStore = async (store: EcommerceStore) => {
    if (syncingStoreId) return;
    setSyncingStoreId(store.id);
    setSyncError(null);
    try {
      const result =
        store.platform === 'woocommerce'
          ? await fetchWooCommerceOverview(store.storeUrl)
          : await fetchShopifyOverview(store.storeUrl);
      setSyncResults((prev) => ({ ...prev, [store.id]: result }));
      if (result.synced) {
        const summary = `${result.totalOrders ?? 0} recent orders · ${
          result.pendingOrdersCount ?? 0
        } pending · ${result.totalProducts ?? 0} catalog items`;
        await onSaveStore({
          id: store.id,
          businessId: store.businessId,
          platform: store.platform,
          storeName: store.storeName,
          storeUrl: store.storeUrl,
          adminEmail: store.adminEmail || '',
          status: 'Connected',
          currency: store.currency || 'USD',
          monthlyOrdersTarget: store.monthlyOrdersTarget ?? 0,
          notes: store.notes || '',
          lastSyncAt: result.syncedAt || new Date().toISOString(),
          lastSyncSummary: summary,
        });
      } else if (result.reason) {
        setSyncError(`${store.storeName}: ${result.reason}`);
      }
    } catch (err) {
      setSyncError(
        err instanceof Error ? err.message : 'Unable to sync store metrics right now.'
      );
    } finally {
      setSyncingStoreId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>WooCommerce &amp; Shopify Store Ops</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage client storefronts, sync live catalog and order feeds through the server proxy, and assign fulfillment tasks.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            disabled={businesses.length === 0}
            onClick={() => openAddModal('woocommerce')}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[44px] text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            Add Store
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Total stores</span>
            <Store className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
            {stats.total}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {stats.connected} connected
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>WooCommerce</span>
            <ShoppingCart className="w-4 h-4 text-purple-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
            {stats.woo}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {configStatus?.woocommerceConfigured ? 'API keys configured' : 'Env keys pending'}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Shopify</span>
            <ShoppingBag className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
            {stats.shopify}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {configStatus?.shopifyConfigured ? 'Admin token configured' : 'Env token pending'}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Sync gateway</span>
            <Layers className="w-4 h-4 text-blue-500" />
          </div>
          <div className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Server Proxy Active
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Credentials stored server-side
          </div>
        </div>
      </section>

      {syncError && (
        <div className="bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900/60 rounded-lg px-4 py-3 flex items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-300">
          <span>{syncError}</span>
          <button
            type="button"
            onClick={() => setSyncError(null)}
            className="text-amber-700 dark:text-amber-200 font-semibold hover:underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              { id: 'all', label: 'All Platforms' },
              { id: 'woocommerce', label: 'WooCommerce' },
              { id: 'shopify', label: 'Shopify' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPlatformFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                platformFilter === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {!lockedBusinessId && (
          <select
            value={businessFilter}
            onChange={(e) => setBusinessFilter(e.target.value)}
            aria-label="Filter stores by client business"
            className="text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
          >
            <option value="all">All Client Businesses ({businesses.length})</option>
            {businesses.map((biz) => (
              <option key={biz.id} value={biz.id}>
                {biz.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Store Cards */}
      {scopedStores.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg p-10 text-center space-y-3">
          <Store className="w-8 h-8 text-slate-400 mx-auto" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            No e-commerce stores added yet
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Add a client&apos;s WooCommerce or Shopify storefront to track order volume, manage catalog operations, and trigger live server-side store syncs.
          </p>
          {businesses.length > 0 && (
            <button
              type="button"
              onClick={() => openAddModal('woocommerce')}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md"
            >
              <Plus className="w-3.5 h-3.5" />
              Add First Store
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {scopedStores.map((store) => {
            const live = syncResults[store.id];
            const isSyncing = syncingStoreId === store.id;
            const isWoo = store.platform === 'woocommerce';

            return (
              <div
                key={store.id}
                className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                          isWoo
                            ? 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-900/60'
                            : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/60'
                        }`}
                      >
                        {isWoo ? 'WooCommerce' : 'Shopify'}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {store.storeName}
                      </h3>
                    </div>
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 flex-wrap">
                      <span>{store.businessName}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          store.status === 'Connected'
                            ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                            : store.status === 'Needs Credentials'
                              ? 'text-amber-700 dark:text-amber-400 font-semibold'
                              : 'text-slate-600 dark:text-slate-400'
                        }
                      >
                        {store.status}
                      </span>
                    </div>
                  </div>

                  <a
                    href={store.storeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline shrink-0"
                  >
                    <span>Visit</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="p-2.5 rounded-md bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800">
                    <div className="text-slate-500 dark:text-slate-400">Currency</div>
                    <div className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-slate-100">
                      {store.currency || 'USD'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-md bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800">
                    <div className="text-slate-500 dark:text-slate-400">Order Target</div>
                    <div className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-slate-100">
                      {store.monthlyOrdersTarget ?? 0}/mo
                    </div>
                  </div>
                  <div className="p-2.5 rounded-md bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800">
                    <div className="text-slate-500 dark:text-slate-400">Last Sync</div>
                    <div className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {store.lastSyncAt
                        ? new Date(store.lastSyncAt).toLocaleDateString()
                        : 'Pending'}
                    </div>
                  </div>
                </div>

                {store.lastSyncSummary && (
                  <div className="text-xs text-slate-600 dark:text-slate-300 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900/50 rounded-md px-3 py-2 flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span className="truncate">{store.lastSyncSummary}</span>
                  </div>
                )}

                {live && live.synced && live.recentOrders && live.recentOrders.length > 0 && (
                  <div className="border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
                    <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/60 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-between">
                      <span>Recent Live Orders</span>
                      <span className="font-mono text-slate-500 dark:text-slate-400">
                        {live.totalProducts ?? 0} products
                      </span>
                    </div>
                    <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-40 overflow-y-auto">
                      {live.recentOrders.slice(0, 5).map((ord) => (
                        <div
                          key={ord.id}
                          className="px-3 py-2 text-xs flex items-center justify-between gap-2"
                        >
                          <div className="font-mono text-slate-800 dark:text-slate-200">
                            {ord.orderNumber} · {ord.status}
                          </div>
                          <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                            {ord.currency} {ord.total}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {store.notes && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                    {store.notes}
                  </p>
                )}

                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      disabled={isSyncing}
                      onClick={() => handleSyncStore(store)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                      {isSyncing ? 'Syncing...' : 'Sync Live Data'}
                    </button>
                    {onCreateStoreTask && (
                      <button
                        type="button"
                        onClick={() => onCreateStoreTask(store)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md"
                      >
                        <Package className="w-3.5 h-3.5" />
                        Create Task
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(store)}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      Edit
                    </button>
                    {confirmDeleteId === store.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteStore(store);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 text-xs text-slate-600 dark:text-slate-300"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(store.id)}
                        aria-label={`Delete ${store.storeName}`}
                        className="p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-md"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Store Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingStore ? 'Edit e-commerce store' : 'Add e-commerce store'}
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {editingStore ? 'Edit Store Connection' : 'Add WooCommerce or Shopify Store'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Platform
                  </label>
                  <select
                    value={formPlatform}
                    onChange={(e) => setFormPlatform(e.target.value as EcommercePlatform)}
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    <option value="woocommerce">WooCommerce</option>
                    <option value="shopify">Shopify</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Client Business
                  </label>
                  <select
                    value={formBusinessId}
                    disabled={Boolean(lockedBusinessId)}
                    onChange={(e) => setFormBusinessId(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 disabled:opacity-60"
                  >
                    {businesses.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Store Name *
                </label>
                <input
                  type="text"
                  required
                  value={formStoreName}
                  onChange={(e) => setFormStoreName(e.target.value)}
                  placeholder="e.g. Savannah Goods Flagship"
                  className="w-full border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Store URL / Domain *
                </label>
                <input
                  type="url"
                  required
                  value={formStoreUrl}
                  onChange={(e) => setFormStoreUrl(e.target.value)}
                  placeholder={
                    formPlatform === 'shopify'
                      ? 'https://your-brand.myshopify.com'
                      : 'https://your-store.com'
                  }
                  className="w-full border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Status
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as EcommerceStoreStatus)}
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    <option value="Connected">Connected</option>
                    <option value="Needs Credentials">Needs Credentials</option>
                    <option value="Setup Pending">Setup Pending</option>
                    <option value="Paused">Paused</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Currency
                  </label>
                  <input
                    type="text"
                    maxLength={10}
                    value={formCurrency}
                    onChange={(e) => setFormCurrency(e.target.value)}
                    placeholder="USD"
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Monthly Order Target
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formOrdersTarget}
                    onChange={(e) => setFormOrdersTarget(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Store Admin Email (Optional)
                </label>
                <input
                  type="email"
                  value={formAdminEmail}
                  onChange={(e) => setFormAdminEmail(e.target.value)}
                  placeholder="ops@store.com"
                  className="w-full border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Operations Notes
                </label>
                <textarea
                  rows={3}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="SKU catalog notes, fulfillment cutoff times, shipping rules..."
                  className="w-full border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="w-full sm:w-auto px-4 py-2.5 min-h-[44px] font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full sm:w-auto px-4 py-2.5 min-h-[44px] font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingStore ? 'Save Changes' : 'Save Store'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
