import {
  CheckCircle2,
  Clock,
  Edit3,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  AccessChecklistChannel,
  AccessChecklistItem,
  AccessChecklistStatus,
  Business,
} from '../types';

export const CORE_ACCESS_CHANNELS: readonly {
  channel: AccessChecklistChannel;
  defaultLabel: string;
  suggestedMethod: string;
}[] = [
  {
    channel: 'Instagram',
    defaultLabel: 'Instagram',
    suggestedMethod: 'Meta Business Suite / Collaborator invite',
  },
  {
    channel: 'Facebook',
    defaultLabel: 'Facebook',
    suggestedMethod: 'Meta Business Partner page access',
  },
  {
    channel: 'Gmail',
    defaultLabel: 'Gmail',
    suggestedMethod: 'Delegated inbox or Google Workspace user',
  },
  {
    channel: 'Metricool',
    defaultLabel: 'Metricool',
    suggestedMethod: 'Metricool brand team invite',
  },
  {
    channel: 'Website',
    defaultLabel: 'Website',
    suggestedMethod: 'Individual admin/editor invite email',
  },
  {
    channel: 'Other',
    defaultLabel: 'Other',
    suggestedMethod: 'Team seat or partner invite',
  },
];

export interface AccessChecklistSavePayload {
  id?: string;
  businessId: string;
  channel: AccessChecklistChannel;
  label: string;
  status: AccessChecklistStatus;
  accessMethod: string;
  notes: string;
  receivedDate: string;
}

interface AccessChecklistViewProps {
  business: Business;
  items: AccessChecklistItem[];
  onSaveItem: (payload: AccessChecklistSavePayload) => Promise<void>;
  onDeleteItem: (item: AccessChecklistItem) => Promise<void>;
}

export function AccessChecklistView({
  business,
  items,
  onSaveItem,
  onDeleteItem,
}: AccessChecklistViewProps) {
  const [editingRow, setEditingRow] = useState<{
    id?: string;
    channel: AccessChecklistChannel;
    label: string;
    status: AccessChecklistStatus;
    accessMethod: string;
    notes: string;
    receivedDate: string;
    isCustom: boolean;
  } | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [modalSaving, setModalSaving] = useState(false);

  const bizItems = useMemo(
    () => items.filter((item) => item.businessId === business.id),
    [items, business.id]
  );

  // Merge the 6 core channels (guaranteed visible) plus any custom extra items added by VA
  const checklistRows = useMemo(() => {
    const usedIds = new Set<string>();
    const coreRows = CORE_ACCESS_CHANNELS.map((spec) => {
      const match = bizItems.find((it) => it.channel === spec.channel);
      if (match) usedIds.add(match.id);
      return {
        key: match?.id || `default_${spec.channel}`,
        existing: match ?? null,
        channel: spec.channel,
        label: match?.label || spec.defaultLabel,
        status: (match?.status || 'Pending') as AccessChecklistStatus,
        accessMethod: match?.accessMethod || '',
        suggestedMethod: spec.suggestedMethod,
        notes: match?.notes || '',
        receivedDate: match?.receivedDate || '',
        isCustom: false,
      };
    });

    const extraRows = bizItems
      .filter((it) => !usedIds.has(it.id))
      .map((it) => ({
        key: it.id,
        existing: it,
        channel: it.channel,
        label: it.label,
        status: it.status,
        accessMethod: it.accessMethod || '',
        suggestedMethod: 'Team invite or delegated access',
        notes: it.notes || '',
        receivedDate: it.receivedDate || '',
        isCustom: true,
      }));

    return [...coreRows, ...extraRows];
  }, [bizItems]);

  const receivedCount = checklistRows.filter((r) => r.status === 'Received').length;
  const totalCount = checklistRows.length;

  const handleToggleStatus = async (row: (typeof checklistRows)[number]) => {
    const nextStatus: AccessChecklistStatus =
      row.status === 'Received' ? 'Pending' : 'Received';
    const todayIso = new Date().toISOString().slice(0, 10);
    setSavingId(row.key);
    try {
      await onSaveItem({
        id: row.existing?.id,
        businessId: business.id,
        channel: row.channel,
        label: row.label,
        status: nextStatus,
        accessMethod: row.accessMethod || row.suggestedMethod,
        notes: row.notes,
        receivedDate:
          nextStatus === 'Received' ? row.receivedDate || todayIso : '',
      });
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRow || modalSaving) return;
    setModalSaving(true);
    try {
      await onSaveItem({
        id: editingRow.id,
        businessId: business.id,
        channel: editingRow.channel,
        label: editingRow.label.trim() || editingRow.channel,
        status: editingRow.status,
        accessMethod: editingRow.accessMethod.trim(),
        notes: editingRow.notes.trim(),
        receivedDate:
          editingRow.status === 'Received'
            ? editingRow.receivedDate || new Date().toISOString().slice(0, 10)
            : editingRow.receivedDate,
      });
      setEditingRow(null);
    } finally {
      setModalSaving(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600';

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Access Checklist ({receivedCount}/{totalCount} Received)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Track onboarding permissions for {business.name} across social, email, Metricool, and website tools.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditingRow({
              channel: 'Other',
              label: '',
              status: 'Pending',
              accessMethod: '',
              notes: '',
              receivedDate: '',
              isCustom: true,
            })
          }
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 sm:py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Other Tool
        </button>
      </div>

      {/* Explicit non-credential security notice */}
      <div className="px-5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
        <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
        <span>
          Track whether delegated access or partner invites are Received or Pending.{' '}
          <span className="font-semibold">Do not enter or store passwords anywhere.</span>
        </span>
      </div>

      <div className="divide-y divide-slate-200 dark:divide-slate-800">
        {checklistRows.map((row) => {
          const isReceived = row.status === 'Received';
          const busy = savingId === row.key;
          return (
            <div
              key={row.key}
              className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {row.label}
                  </span>
                  {row.isCustom && (
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      ({row.channel})
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      isReceived
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {isReceived ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Clock className="w-3.5 h-3.5" />
                    )}
                    {row.status}
                  </span>
                  {isReceived && row.receivedDate && (
                    <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      Received {row.receivedDate}
                    </span>
                  )}
                </div>

                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {row.accessMethod ? `Method: ${row.accessMethod}` : `Suggested: ${row.suggestedMethod}`}
                </div>

                {row.notes && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {row.notes}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleToggleStatus(row)}
                  className={`min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap disabled:opacity-50 ${
                    isReceived
                      ? 'text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                      : 'text-white bg-emerald-700 hover:bg-emerald-800'
                  }`}
                >
                  {busy
                    ? 'Saving...'
                    : isReceived
                      ? 'Mark Pending'
                      : 'Mark Received'}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setEditingRow({
                      id: row.existing?.id,
                      channel: row.channel,
                      label: row.label,
                      status: row.status,
                      accessMethod: row.accessMethod || row.suggestedMethod,
                      notes: row.notes,
                      receivedDate: row.receivedDate,
                      isCustom: row.isCustom,
                    })
                  }
                  className="min-h-[38px] sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Details
                </button>

                {row.existing && row.isCustom && (
                  <button
                    type="button"
                    onClick={() => void onDeleteItem(row.existing!)}
                    aria-label={`Remove ${row.label}`}
                    className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Access Checklist Item Modal */}
      {editingRow && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {editingRow.id
                  ? `Update ${editingRow.label} Access`
                  : 'Add Access Checklist Item'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingRow(null)}
                aria-label="Close"
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="p-4 sm:p-6 space-y-4">
              <div className="p-2.5 rounded-md bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
                Record invite/delegation status only. Never enter passwords, PINs, or API secrets.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Channel
                  </label>
                  <select
                    value={editingRow.channel}
                    disabled={!editingRow.isCustom && Boolean(editingRow.label)}
                    onChange={(e) =>
                      setEditingRow((prev) =>
                        prev
                          ? {
                              ...prev,
                              channel: e.target.value as AccessChecklistChannel,
                            }
                          : null
                      )
                    }
                    className={inputClass}
                  >
                    {CORE_ACCESS_CHANNELS.map((c) => (
                      <option key={c.channel} value={c.channel}>
                        {c.channel}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Status
                  </label>
                  <select
                    value={editingRow.status}
                    onChange={(e) =>
                      setEditingRow((prev) =>
                        prev
                          ? {
                              ...prev,
                              status: e.target.value as AccessChecklistStatus,
                            }
                          : null
                      )
                    }
                    className={inputClass}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Received">Received</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Platform / Tool Label *
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={editingRow.label}
                  onChange={(e) =>
                    setEditingRow((prev) =>
                      prev ? { ...prev, label: e.target.value } : null
                    )
                  }
                  placeholder="e.g., Shopify Staff, Canva Team, Google Analytics"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Access Method (Non-Secret)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={editingRow.accessMethod}
                  onChange={(e) =>
                    setEditingRow((prev) =>
                      prev ? { ...prev, accessMethod: e.target.value } : null
                    )
                  }
                  placeholder="e.g., Meta Business Partner invite / Gmail delegation"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Notes (No passwords)
                </label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={editingRow.notes}
                  onChange={(e) =>
                    setEditingRow((prev) =>
                      prev ? { ...prev, notes: e.target.value } : null
                    )
                  }
                  placeholder="e.g., Invite sent to VA email, waiting client approval..."
                  className={inputClass}
                />
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingRow(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalSaving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md disabled:opacity-50"
                >
                  {modalSaving ? 'Saving...' : 'Save Access Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
