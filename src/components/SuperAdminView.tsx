import {
  Building2,
  CreditCard,
  Edit3,
  ExternalLink,
  Search,
  ShieldCheck,
  ShieldOff,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  formatBillingCycleLabel,
  formatCurrencyAmount,
  isBootstrappedSuperAdminEmail,
  type AdminRoleRecord,
  type AdminRoleType,
  type Business,
  type PaymentRecord,
  type Task,
  type UserProfile,
} from '../types';
import { Avatar } from './Avatar';
import { BusinessStatusText } from './StatusViews';

interface SuperAdminViewProps {
  currentUserUid: string;
  currentUserEmail: string;
  users: UserProfile[];
  adminRoles: AdminRoleRecord[];
  businesses: Business[];
  tasks: Task[];
  payments: PaymentRecord[];
  onToggleUserRolePreference: (
    targetUser: UserProfile,
    nextRole: 'va' | 'client'
  ) => Promise<void>;
  onSetAdminRole: (
    targetUser: UserProfile,
    role: AdminRoleType | 'none'
  ) => Promise<void>;
  onOpenBusiness: (biz: Business) => void;
  onEditBusiness: (biz: Business) => void;
  onOpenPortal: (biz: Business) => void;
  onDeleteBusiness: (biz: Business) => Promise<void>;
}

export function SuperAdminView({
  currentUserUid,
  currentUserEmail,
  users,
  adminRoles,
  businesses,
  tasks,
  payments,
  onToggleUserRolePreference,
  onSetAdminRole,
  onOpenBusiness,
  onEditBusiness,
  onOpenPortal,
  onDeleteBusiness,
}: SuperAdminViewProps) {
  const [userSearch, setUserSearch] = useState('');
  const [businessSearch, setBusinessSearch] = useState('');
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [confirmDeleteBizId, setConfirmDeleteBizId] = useState<string | null>(
    null
  );
  const [deletingBizId, setDeletingBizId] = useState<string | null>(null);

  const adminByUid = useMemo(() => {
    const map = new Map<string, AdminRoleRecord>();
    for (const rec of adminRoles) {
      map.set(rec.uid, rec);
    }
    return map;
  }, [adminRoles]);

  const userByUid = useMemo(() => {
    const map = new Map<string, UserProfile>();
    for (const u of users) {
      map.set(u.uid, u);
    }
    return map;
  }, [users]);

  const activeAdminCount = useMemo(() => {
    const uids = new Set<string>();
    for (const u of users) {
      if (isBootstrappedSuperAdminEmail(u.email)) uids.add(u.uid);
    }
    for (const a of adminRoles) {
      if (a.isActive) uids.add(a.uid);
    }
    return Math.max(uids.size, 1);
  }, [users, adminRoles]);

  const paidRevenueSummary = useMemo(() => {
    let usd = 0;
    let kes = 0;
    for (const p of payments) {
      if (p.status === 'Paid') {
        if (p.currency === 'KES') kes += p.amount;
        else usd += p.amount;
      }
    }
    return { usd, kes };
  }, [payments]);

  const openTaskCount = useMemo(
    () =>
      tasks.filter(
        (t) => t.status !== 'Completed' && t.status !== 'Archive'
      ).length,
    [tasks]
  );

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    const sorted = [...users].sort((a, b) => {
      const aBoot = isBootstrappedSuperAdminEmail(a.email) ? 1 : 0;
      const bBoot = isBootstrappedSuperAdminEmail(b.email) ? 1 : 0;
      if (aBoot !== bBoot) return bBoot - aBoot;
      const aAdm = adminByUid.get(a.uid)?.isActive ? 1 : 0;
      const bAdm = adminByUid.get(b.uid)?.isActive ? 1 : 0;
      if (aAdm !== bAdm) return bAdm - aAdm;
      return a.displayName.localeCompare(b.displayName);
    });
    if (!q) return sorted;
    return sorted.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.businessName || '').toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q)
    );
  }, [users, userSearch, adminByUid]);

  const filteredBusinesses = useMemo(() => {
    const q = businessSearch.trim().toLowerCase();
    if (!q) return businesses;
    return businesses.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.clientName.toLowerCase().includes(q) ||
        b.clientEmail.toLowerCase().includes(q) ||
        (b.selectedServiceName || '').toLowerCase().includes(q)
    );
  }, [businesses, businessSearch]);

  const handleRolePrefToggle = async (targetUser: UserProfile) => {
    if (busyUid) return;
    setBusyUid(targetUser.uid);
    try {
      const nextRole = targetUser.rolePreference === 'va' ? 'client' : 'va';
      await onToggleUserRolePreference(targetUser, nextRole);
    } finally {
      setBusyUid(null);
    }
  };

  const handleAdminChange = async (
    targetUser: UserProfile,
    nextAdminRole: AdminRoleType | 'none'
  ) => {
    if (busyUid) return;
    setBusyUid(targetUser.uid);
    try {
      await onSetAdminRole(targetUser, nextAdminRole);
    } finally {
      setBusyUid(null);
    }
  };

  const handleConfirmDeleteBiz = async (biz: Business) => {
    if (deletingBizId) return;
    setDeletingBizId(biz.id);
    try {
      await onDeleteBusiness(biz);
      setConfirmDeleteBizId(null);
    } finally {
      setDeletingBizId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-[#0F213B] text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-blue-400" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                Super Admin Console
              </h1>
              <span className="text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900/60 rounded px-2 py-0.5">
                Platform Owner
              </span>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 break-all">
              Signed in with full platform governance as{' '}
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {currentUserEmail}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Total users</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
            {users.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {activeAdminCount} {activeAdminCount === 1 ? 'super admin' : 'super admins'}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>All businesses</span>
            <Building2 className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-blue-600 dark:text-blue-400 font-mono tabular-nums">
            {businesses.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {businesses.filter((b) => b.status === 'Active').length} active
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Platform tasks</span>
            <UserCheck className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
            {tasks.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {openTaskCount} open
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Paid revenue</span>
            <CreditCard className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums truncate">
            {formatCurrencyAmount(paidRevenueSummary.usd, 'USD')}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {paidRevenueSummary.kes > 0
              ? `+ ${formatCurrencyAmount(paidRevenueSummary.kes, 'KES')}`
              : `${payments.length} invoices total`}
          </div>
        </div>
      </section>

      {/* User Accounts & Admin Permissions */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              User Accounts &amp; Admin Permissions
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Manage workspace roles and grant or revoke platform admin access
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search users or email..."
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-md w-full bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        {filteredUsers.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No matching user accounts found.
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-200 dark:divide-slate-800">
              {filteredUsers.map((u) => {
                const isBootstrapped = isBootstrappedSuperAdminEmail(u.email);
                const adminRec = adminByUid.get(u.uid);
                const currentAdminRole: AdminRoleType | 'none' = isBootstrapped
                  ? 'super_admin'
                  : adminRec && adminRec.isActive
                    ? adminRec.role
                    : 'none';
                const isSelf = u.uid === currentUserUid;
                const isLocked = isBootstrapped || isSelf;

                return (
                  <div key={u.uid} className="p-4 space-y-3">
                    <div className="flex items-start gap-3">
                      <Avatar src={u.photoUrl} name={u.displayName} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {u.displayName}
                          </span>
                          {currentAdminRole === 'super_admin' && (
                            <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900/60 rounded px-1.5 py-0.5">
                              Super Admin
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 break-all mt-0.5">
                          {u.email}
                        </div>
                        {(u.businessName || u.phone) && (
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                            {[u.businessName, u.phone].filter(Boolean).join(' · ')}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        disabled={busyUid === u.uid || isBootstrapped}
                        onClick={() => handleRolePrefToggle(u)}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md disabled:opacity-50"
                      >
                        Mode: {u.rolePreference === 'va' ? 'VA Admin' : 'Client'}
                      </button>

                      {!isLocked && (
                        <select
                          value={currentAdminRole}
                          disabled={busyUid === u.uid}
                          onChange={(e) =>
                            handleAdminChange(
                              u,
                              e.target.value as AdminRoleType | 'none'
                            )
                          }
                          aria-label={`Admin role for ${u.displayName}`}
                          className="text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                        >
                          <option value="none">Standard User</option>
                          <option value="super_admin">Super Admin</option>
                        </select>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Contact</th>
                    <th className="py-3 px-4">Workspace Mode</th>
                    <th className="py-3 px-4">Privilege Tier</th>
                    <th className="py-3 px-4 text-right">Access Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                  {filteredUsers.map((u) => {
                    const isBootstrapped = isBootstrappedSuperAdminEmail(u.email);
                    const adminRec = adminByUid.get(u.uid);
                    const currentAdminRole: AdminRoleType | 'none' =
                      isBootstrapped
                        ? 'super_admin'
                        : adminRec && adminRec.isActive
                          ? adminRec.role
                          : 'none';
                    const isSelf = u.uid === currentUserUid;
                    const isLocked = isBootstrapped || isSelf;

                    return (
                      <tr
                        key={u.uid}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar
                              src={u.photoUrl}
                              name={u.displayName}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                                {u.displayName}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                {u.email}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                          <div>{u.businessName || '—'}</div>
                          {u.phone && (
                            <div className="text-slate-500 dark:text-slate-400 font-mono">
                              {u.phone}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            disabled={busyUid === u.uid || isBootstrapped}
                            onClick={() => handleRolePrefToggle(u)}
                            className="px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md disabled:opacity-60"
                            title={
                              isBootstrapped
                                ? 'Primary Super Admin stays in VA Admin mode'
                                : 'Toggle workspace mode'
                            }
                          >
                            {u.rolePreference === 'va'
                              ? 'VA Admin'
                              : 'Client Portal'}
                          </button>
                        </td>
                        <td className="py-3 px-4">
                          {currentAdminRole === 'super_admin' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-300">
                              <ShieldCheck className="w-3.5 h-3.5" />
                              Super Admin
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                              <ShieldOff className="w-3.5 h-3.5" />
                              Standard User
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {isLocked ? (
                            <span className="text-xs text-slate-400 dark:text-slate-500">
                              Primary Protected
                            </span>
                          ) : (
                            <select
                              value={currentAdminRole}
                              disabled={busyUid === u.uid}
                              onChange={(e) =>
                                handleAdminChange(
                                  u,
                                  e.target.value as AdminRoleType | 'none'
                                )
                              }
                              aria-label={`Admin role for ${u.displayName}`}
                              className="text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                            >
                              <option value="none">Standard User</option>
                              <option value="super_admin">Super Admin</option>
                            </select>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Platform Client Businesses Governance */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              All Client Businesses ({businesses.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Full cross-account governance across all workspaces
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={businessSearch}
              onChange={(e) => setBusinessSearch(e.target.value)}
              placeholder="Search businesses or clients..."
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-md w-full bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        {filteredBusinesses.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No client businesses found.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {filteredBusinesses.map((biz) => {
              const ownerUser = userByUid.get(biz.ownerId);
              const bizTasksCount = tasks.filter(
                (t) =>
                  t.businessId === biz.id &&
                  t.status !== 'Completed' &&
                  t.status !== 'Archive'
              ).length;
              const isConfirming = confirmDeleteBizId === biz.id;

              return (
                <div
                  key={biz.id}
                  className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <Avatar src={biz.avatarUrl} name={biz.name} size="md" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => onOpenBusiness(biz)}
                          className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 text-left truncate"
                        >
                          {biz.name}
                        </button>
                        <BusinessStatusText status={biz.status} />
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                        <span>
                          Client: {biz.clientName} ({biz.clientEmail})
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          Owner: {ownerUser?.displayName || ownerUser?.email || biz.ownerId}
                        </span>
                        {biz.selectedServiceName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-blue-600 dark:text-blue-400 font-medium">
                              {biz.selectedServiceName} (
                              {formatBillingCycleLabel(biz.billingCycle)})
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {bizTasksCount} open tasks
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenBusiness(biz)}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
                    >
                      Workspace
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditBusiness(biz)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-md whitespace-nowrap"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPortal(biz)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Portal
                    </button>
                    {isConfirming ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={deletingBizId === biz.id}
                          onClick={() => handleConfirmDeleteBiz(biz)}
                          className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md whitespace-nowrap disabled:opacity-50"
                        >
                          {deletingBizId === biz.id
                            ? 'Deleting...'
                            : 'Confirm Delete'}
                        </button>
                        <button
                          type="button"
                          disabled={deletingBizId === biz.id}
                          onClick={() => setConfirmDeleteBizId(null)}
                          className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteBizId(biz.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 dark:text-red-400 bg-white dark:bg-slate-800 border border-red-200 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-md whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
