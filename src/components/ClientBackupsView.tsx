import {
  ArchiveRestore,
  CheckCircle2,
  Download,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ClientBackup } from '../types';

interface ClientBackupsViewProps {
  backups: ClientBackup[];
  onRestoreBackup: (backup: ClientBackup) => Promise<void>;
  onDownloadBackup: (backup: ClientBackup) => Promise<void>;
  onDeleteBackup: (backup: ClientBackup) => Promise<void>;
}

function formatBackupTimestamp(backup: ClientBackup): string {
  const ts = backup.createdAt;
  if (ts && typeof ts.toDate === 'function') {
    return ts.toDate().toLocaleString([], {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return 'Just now';
}

function formatIsoTimestamp(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ClientBackupsView({
  backups,
  onRestoreBackup,
  onDownloadBackup,
  onDeleteBackup,
}: ClientBackupsViewProps) {
  const [search, setSearch] = useState('');
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredBackups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return backups;
    return backups.filter(
      (b) =>
        b.businessName.toLowerCase().includes(q) ||
        b.clientName.toLowerCase().includes(q) ||
        b.clientEmail.toLowerCase().includes(q) ||
        b.deletedByEmail.toLowerCase().includes(q)
    );
  }, [backups, search]);

  const stats = useMemo(() => {
    let restoredCount = 0;
    let totalChildRecords = 0;
    for (const b of backups) {
      if (b.restoredAt) restoredCount += 1;
      totalChildRecords += Number(b.totalRecords) || 0;
    }
    return {
      totalBackups: backups.length,
      restoredCount,
      unrestoredCount: backups.length - restoredCount,
      totalRecordsProtected: backups.length + totalChildRecords,
    };
  }, [backups]);

  const countItems = (backup: ClientBackup) => [
    { label: 'Tasks', value: backup.counts?.tasks ?? 0 },
    { label: 'Milestones', value: backup.counts?.milestones ?? 0 },
    { label: 'Needs', value: backup.counts?.needs ?? 0 },
    { label: 'Appointments', value: backup.counts?.appointments ?? 0 },
    { label: 'Payments', value: backup.counts?.payments ?? 0 },
    { label: 'Messages', value: backup.counts?.messages ?? 0 },
    { label: 'Notifications', value: backup.counts?.notifications ?? 0 },
    { label: 'Time logs', value: backup.counts?.timeEntries ?? 0 },
    { label: 'Social', value: backup.counts?.socialAccounts ?? 0 },
    { label: 'VA items', value: backup.counts?.vaWorkItems ?? 0 },
    { label: 'Stores', value: backup.counts?.ecommerceStores ?? 0 },
    { label: 'Access checklist', value: backup.counts?.accessChecklistItems ?? 0 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <ArchiveRestore className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>Client Deletion Backups</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Every deleted client business and all linked tasks, timelines, appointments, messages, payments, notifications, time logs, social accounts, VA work items, stores, and access checklist records are backed up automatically before removal.
          </p>
        </div>
      </div>

      {/* Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Saved client backups
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
            {stats.totalBackups}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {stats.unrestoredCount} awaiting restore
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total records protected
          </div>
          <div className="mt-2 text-2xl font-bold text-blue-600 dark:text-blue-400 font-mono tabular-nums">
            {stats.totalRecordsProtected}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Businesses &amp; child items
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Restored snapshots
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
            {stats.restoredCount}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Private to admin &amp; owner</span>
          </div>
        </div>
      </section>

      {/* Backups List */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Deleted Client Snapshots
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Restore everything back to your active workspace in one click or download a JSON archive.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search backups..."
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-md w-full bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        {backups.length === 0 ? (
          <div className="p-10 text-center max-w-lg mx-auto space-y-2.5">
            <ArchiveRestore className="w-9 h-9 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              No deleted client backups yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Whenever you delete a client business or clear clients from your workspace, Deskline automatically stores a full recovery snapshot here first.
            </p>
          </div>
        ) : filteredBackups.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No backups match &ldquo;{search}&rdquo;.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {filteredBackups.map((backup) => {
              const isRestoring = restoringId === backup.id;
              const isDownloading = downloadingId === backup.id;
              const isConfirmingDelete = confirmDeleteId === backup.id;
              const isDeleting = deletingId === backup.id;
              const isBusy = isRestoring || isDownloading || isDeleting;
              const items = countItems(backup);

              return (
                <div
                  key={backup.id}
                  className="p-5 space-y-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {backup.businessName}
                        </h3>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {backup.reason === 'clear_all'
                            ? 'From Clear All'
                            : 'Deleted client'}
                        </span>
                        {backup.restoredAt && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            Restored {formatIsoTimestamp(backup.restoredAt)}
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2 flex-wrap">
                        <span>{backup.clientName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="break-all">{backup.clientEmail}</span>
                      </div>

                      <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2 flex-wrap">
                        <span>Backed up {formatBackupTimestamp(backup)}</span>
                        <span aria-hidden="true">·</span>
                        <span>By {backup.deletedByEmail}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {backup.totalRecords} child{' '}
                          {backup.totalRecords === 1 ? 'record' : 'records'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          setRestoringId(backup.id);
                          try {
                            await onRestoreBackup(backup);
                          } finally {
                            setRestoringId(null);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors disabled:opacity-50 whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        {isRestoring
                          ? 'Restoring...'
                          : backup.restoredAt
                            ? 'Restore Again'
                            : 'Restore Everything'}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          setDownloadingId(backup.id);
                          try {
                            await onDownloadBackup(backup);
                          } finally {
                            setDownloadingId(null);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors disabled:opacity-50 whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        {isDownloading ? 'Exporting...' : 'JSON'}
                      </button>

                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={async () => {
                              setDeletingId(backup.id);
                              try {
                                await onDeleteBackup(backup);
                                setConfirmDeleteId(null);
                              } finally {
                                setDeletingId(null);
                              }
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors disabled:opacity-50 whitespace-nowrap"
                          >
                            {isDeleting ? 'Deleting...' : 'Confirm Delete'}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(backup.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 dark:text-red-400 bg-white dark:bg-slate-800 border border-red-200 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-md transition-colors disabled:opacity-50 whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Child record counts grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
                    {items.map((item) => (
                      <div
                        key={item.label}
                        className="px-2.5 py-1.5 rounded-md border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="text-slate-500 dark:text-slate-400 truncate">
                          {item.label}
                        </span>
                        <span
                          className={`font-mono tabular-nums font-semibold ${
                            item.value > 0
                              ? 'text-slate-900 dark:text-slate-100'
                              : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          {item.value}
                        </span>
                      </div>
                    ))}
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
