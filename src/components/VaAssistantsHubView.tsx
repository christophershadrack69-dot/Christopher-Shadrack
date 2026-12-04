import {
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  normalizeVaType,
  VA_SPECIALTIES,
  type Business,
  type BusinessWorkspaceTab,
  type NavSection,
  type TaskPriority,
  type VaType,
  type VaWorkItem,
  type VaWorkStatus,
} from '../types';

interface VaAssistantsHubViewProps {
  businesses: Business[];
  workItems: VaWorkItem[];
  lockedBusinessId?: string;
  selectedSpecialty?: 'all' | VaType;
  onSelectSpecialty?: (specialty: 'all' | VaType) => void;
  onSaveWorkItem: (data: {
    id?: string;
    businessId: string;
    vaType: VaType;
    title: string;
    deliverableTool: string;
    status: VaWorkStatus;
    priority: TaskPriority;
    dueDate: string;
    notes?: string;
  }) => Promise<void>;
  onUpdateStatus: (item: VaWorkItem, status: VaWorkStatus) => Promise<void>;
  onDeleteWorkItem: (item: VaWorkItem) => Promise<void>;
  onConvertToTask: (item: VaWorkItem) => void;
  onNavigateTool: (section: NavSection, businessId?: string) => void;
  onOpenWorkspaceTab?: (tab: BusinessWorkspaceTab) => void;
}

export function VaAssistantsHubView({
  businesses,
  workItems,
  lockedBusinessId,
  selectedSpecialty: controlledSpecialty,
  onSelectSpecialty,
  onSaveWorkItem,
  onUpdateStatus,
  onDeleteWorkItem,
  onConvertToTask,
  onNavigateTool,
  onOpenWorkspaceTab,
}: VaAssistantsHubViewProps) {
  const [internalSpecialty, setInternalSpecialty] = useState<'all' | VaType>('all');
  const selectedSpecialty = controlledSpecialty ?? internalSpecialty;
  const setSelectedSpecialty = (next: 'all' | VaType) => {
    if (onSelectSpecialty) {
      onSelectSpecialty(next);
    } else {
      setInternalSpecialty(next);
    }
  };
  const [businessFilter, setBusinessFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<VaWorkItem | null>(null);
  const [formBusinessId, setFormBusinessId] = useState<string>(
    lockedBusinessId || businesses[0]?.id || ''
  );
  const [formVaType, setFormVaType] = useState<VaType>('admin');
  const [formTitle, setFormTitle] = useState('');
  const [formTool, setFormTool] = useState('Gmail');
  const [formStatus, setFormStatus] = useState<VaWorkStatus>('Active');
  const [formPriority, setFormPriority] = useState<TaskPriority>('Medium');
  const [formDueDate, setFormDueDate] = useState(
    new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)
  );
  const [formNotes, setFormNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const effectiveBusinessFilter = lockedBusinessId || businessFilter;

  const scopedToBusiness = useMemo(() => {
    return workItems
      .map((item) => ({ ...item, vaType: normalizeVaType(item.vaType) }))
      .filter((item) =>
        effectiveBusinessFilter !== 'all'
          ? item.businessId === effectiveBusinessFilter
          : true
      );
  }, [workItems, effectiveBusinessFilter]);

  const scopedItems = useMemo(() => {
    if (selectedSpecialty === 'all') return scopedToBusiness;
    return scopedToBusiness.filter((item) => item.vaType === selectedSpecialty);
  }, [scopedToBusiness, selectedSpecialty]);

  const openNewItemModal = (presetType?: VaType) => {
    const typeToUse =
      presetType || (selectedSpecialty !== 'all' ? selectedSpecialty : 'admin');
    const specMeta = VA_SPECIALTIES.find((s) => s.id === typeToUse);
    setEditingItem(null);
    setFormBusinessId(
      effectiveBusinessFilter !== 'all'
        ? effectiveBusinessFilter
        : businesses[0]?.id || ''
    );
    setFormVaType(typeToUse);
    setFormTitle('');
    setFormTool(specMeta?.defaultToolLabel || 'Deskline Workspace');
    setFormStatus('Active');
    setFormPriority('Medium');
    setFormDueDate(new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10));
    setFormNotes('');
    setModalOpen(true);
  };

  const openEditItemModal = (item: VaWorkItem) => {
    setEditingItem(item);
    setFormBusinessId(lockedBusinessId || item.businessId);
    setFormVaType(normalizeVaType(item.vaType));
    setFormTitle(item.title);
    setFormTool(item.deliverableTool);
    setFormStatus(item.status);
    setFormPriority(item.priority);
    setFormDueDate(item.dueDate || '');
    setFormNotes(item.notes || '');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetBizId = lockedBusinessId || formBusinessId;
    if (!targetBizId || !formTitle.trim() || saving) return;
    setSaving(true);
    try {
      await onSaveWorkItem({
        id: editingItem?.id,
        businessId: targetBizId,
        vaType: formVaType,
        title: formTitle.trim(),
        deliverableTool: formTool.trim() || 'Deskline Workspace',
        status: formStatus,
        priority: formPriority,
        dueDate: formDueDate,
        notes: formNotes.trim(),
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>VA Services Hub</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Coordinate work streams across 8 Virtual Assistant departments and convert deliverables into client tasks.
          </p>
        </div>

        <button
          type="button"
          disabled={businesses.length === 0}
          onClick={() => openNewItemModal()}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[44px] text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" />
          New VA Work Item
        </button>
      </div>

      {/* 8 VA Department Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {VA_SPECIALTIES.map((spec) => {
          const isSelected = selectedSpecialty === spec.id;
          const deptItems = scopedToBusiness.filter((item) => item.vaType === spec.id);
          const activeCount = deptItems.filter((item) => item.status !== 'Delivered').length;

          return (
            <div
              key={spec.id}
              className={`bg-white dark:bg-slate-900 border rounded-lg p-4 flex flex-col justify-between gap-3 transition-colors ${
                isSelected
                  ? 'border-blue-600 ring-1 ring-blue-600/30'
                  : 'border-slate-200/80 dark:border-slate-800'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedSpecialty(isSelected ? 'all' : spec.id)
                    }
                    className="text-left text-xs font-bold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400"
                  >
                    {spec.label}
                  </button>
                  <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                    {activeCount}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                  {spec.description}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  {spec.links.map((link) => (
                    <button
                      key={link.label}
                      type="button"
                      onClick={() => {
                        if (onOpenWorkspaceTab && link.businessTab) {
                          onOpenWorkspaceTab(link.businessTab);
                        } else {
                          onNavigateTool(link.section, lockedBusinessId);
                        }
                      }}
                      className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                    >
                      <span>{link.label}</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={businesses.length === 0}
                  onClick={() => openNewItemModal(spec.id)}
                  className="text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white disabled:opacity-40 ml-auto whitespace-nowrap"
                >
                  + Queue
                </button>
              </div>
            </div>
          );
        })}
      </section>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setSelectedSpecialty('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              selectedSpecialty === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            All Departments ({scopedToBusiness.length})
          </button>
          {VA_SPECIALTIES.map((spec) => {
            const count = scopedToBusiness.filter((item) => item.vaType === spec.id).length;
            const active = selectedSpecialty === spec.id;
            return (
              <button
                key={spec.id}
                type="button"
                onClick={() => setSelectedSpecialty(active ? 'all' : spec.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {spec.label} ({count})
              </button>
            );
          })}
        </div>

        {!lockedBusinessId && (
          <select
            value={businessFilter}
            onChange={(e) => setBusinessFilter(e.target.value)}
            aria-label="Filter VA work items by client business"
            className="text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0"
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

      {/* Work Items Queue */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Department Work Queue ({scopedItems.length})
          </h2>
        </div>

        {scopedItems.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No VA department work items queued for this filter yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {scopedItems.map((item) => {
              const deptLabel =
                VA_SPECIALTIES.find((s) => s.id === item.vaType)?.label || item.vaType;
              return (
                <div
                  key={item.id}
                  className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => openEditItemModal(item)}
                        className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 text-left"
                      >
                        {item.title}
                      </button>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {deptLabel}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 flex-wrap">
                      <span>{item.businessName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.deliverableTool}</span>
                      <span aria-hidden="true">·</span>
                      <span>Priority: {item.priority}</span>
                      {item.dueDate && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">Due {item.dueDate}</span>
                        </>
                      )}
                    </div>
                    {item.notes && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                        {item.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    <select
                      value={item.status}
                      onChange={(e) =>
                        onUpdateStatus(item, e.target.value as VaWorkStatus)
                      }
                      aria-label={`Status for ${item.title}`}
                      className="text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                    >
                      <option value="Backlog">Backlog</option>
                      <option value="Active">Active</option>
                      <option value="Waiting Client">Waiting Client</option>
                      <option value="Delivered">Delivered</option>
                      <option value="Paused">Paused</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => onConvertToTask(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900/60 rounded-md hover:bg-blue-100 dark:hover:bg-blue-900/60"
                    >
                      {item.status === 'Delivered' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <ClipboardCheck className="w-3.5 h-3.5" />
                      )}
                      Convert to Task
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteWorkItem(item)}
                      aria-label={`Delete ${item.title}`}
                      className="p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-md"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingItem ? 'Edit VA work item' : 'New VA work item'}
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {editingItem ? 'Edit VA Work Item' : 'Create VA Department Work Item'}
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
                    VA Department
                  </label>
                  <select
                    value={formVaType}
                    onChange={(e) => {
                      const nextType = e.target.value as VaType;
                      setFormVaType(nextType);
                      const matched = VA_SPECIALTIES.find((s) => s.id === nextType);
                      if (matched) setFormTool(matched.defaultToolLabel);
                    }}
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    {VA_SPECIALTIES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Client Business
                  </label>
                  <select
                    value={lockedBusinessId || formBusinessId}
                    disabled={Boolean(lockedBusinessId)}
                    onChange={(e) => setFormBusinessId(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 disabled:opacity-75"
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
                  Deliverable Title *
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Audit 24 Shopify product descriptions"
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
                    onChange={(e) => setFormStatus(e.target.value as VaWorkStatus)}
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    <option value="Backlog">Backlog</option>
                    <option value="Active">Active</option>
                    <option value="Waiting Client">Waiting Client</option>
                    <option value="Delivered">Delivered</option>
                    <option value="Paused">Paused</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Priority
                  </label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as TaskPriority)}
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={formDueDate}
                    onChange={(e) => setFormDueDate(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Deliverable Tool
                </label>
                <input
                  type="text"
                  value={formTool}
                  onChange={(e) => setFormTool(e.target.value)}
                  className="w-full border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Notes
                </label>
                <textarea
                  rows={3}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="SOP steps, handoff instructions, or checklist..."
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
                  {saving ? 'Saving...' : editingItem ? 'Save Item' : 'Add Work Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
