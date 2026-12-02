import {
  Check,
  ExternalLink,
  MessageCircle,
  Phone,
  Search,
  Send,
  UserCheck,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  buildWhatsappAppointmentMessage,
  buildWhatsappCheckInMessage,
  buildWhatsappPaymentReminderMessage,
  buildWhatsappTaskUpdateMessage,
  buildWhatsappUrl,
  isValidWhatsappPhone,
} from '../lib/whatsapp';
import {
  BLUEPRINT_LIMITS,
  formatCurrencyAmount,
  formatTaskStatusLabel,
  sanitizeText,
  type Appointment,
  type Business,
  type PaymentRecord,
  type Task,
  type UserProfile,
} from '../types';
import { Avatar } from './Avatar';

type TemplateKind = 'checkin' | 'task' | 'appointment' | 'payment' | 'custom';

interface WhatsAppViewProps {
  businesses: Business[];
  tasks: Task[];
  appointments: Appointment[];
  payments: PaymentRecord[];
  userProfile: UserProfile | null;
  vaDisplayName: string;
  selectedBusinessId?: string | null;
  onOpenMyContact: () => void;
  onUpdateBusinessWhatsapp: (
    business: Business,
    clientWhatsapp: string,
    vaWhatsapp: string
  ) => Promise<void>;
  onLogToClientMessages?: (payload: {
    businessId: string;
    body: string;
    messageType: 'message' | 'deliverable';
    attachmentUrl: string;
    attachmentLabel: string;
    taskId: string;
  }) => Promise<void>;
}

export function WhatsAppView({
  businesses,
  tasks,
  appointments,
  payments,
  userProfile,
  vaDisplayName,
  selectedBusinessId,
  onOpenMyContact,
  onUpdateBusinessWhatsapp,
  onLogToClientMessages,
}: WhatsAppViewProps) {
  const [activeBizId, setActiveBizId] = useState<string>(
    selectedBusinessId || businesses[0]?.id || ''
  );
  const [directorySearch, setDirectorySearch] = useState('');
  const [templateKind, setTemplateKind] = useState<TemplateKind>('checkin');
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [selectedApptId, setSelectedApptId] = useState('');
  const [selectedPaymentId, setSelectedPaymentId] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [editingNumbers, setEditingNumbers] = useState(false);
  const [clientPhoneDraft, setClientPhoneDraft] = useState('');
  const [vaPhoneDraft, setVaPhoneDraft] = useState('');
  const [savingPhone, setSavingPhone] = useState(false);
  const [loggingCopy, setLoggingCopy] = useState(false);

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

  const senderName =
    userProfile?.displayName?.trim() || vaDisplayName || 'Deskline Assistant';
  const myVaPhone = userProfile?.phone?.trim() || '';

  const bizTasks = useMemo(
    () =>
      activeBusiness
        ? tasks.filter(
            (t) => t.businessId === activeBusiness.id && t.status !== 'Archive'
          )
        : [],
    [tasks, activeBusiness]
  );

  const bizAppointments = useMemo(
    () =>
      activeBusiness
        ? appointments.filter(
            (a) =>
              a.businessId === activeBusiness.id && a.status !== 'Cancelled'
          )
        : [],
    [appointments, activeBusiness]
  );

  const bizPayments = useMemo(
    () =>
      activeBusiness
        ? payments.filter((p) => p.businessId === activeBusiness.id)
        : [],
    [payments, activeBusiness]
  );

  useEffect(() => {
    if (!activeBusiness) return;
    setClientPhoneDraft(activeBusiness.clientWhatsapp ?? '');
    setVaPhoneDraft(activeBusiness.vaWhatsapp || myVaPhone || '');
    setEditingNumbers(!isValidWhatsappPhone(activeBusiness.clientWhatsapp));
    setSelectedTaskId(bizTasks[0]?.id ?? '');
    setSelectedApptId(bizAppointments[0]?.id ?? '');
    setSelectedPaymentId(
      bizPayments.find((p) => p.status === 'Pending' || p.status === 'Failed')
        ?.id ??
        bizPayments[0]?.id ??
        ''
    );
  }, [activeBusiness?.id]);

  useEffect(() => {
    if (!activeBusiness) {
      setMessageBody('');
      return;
    }
    if (templateKind === 'custom') return;

    if (templateKind === 'checkin') {
      const openCount = bizTasks.filter((t) => t.status !== 'Completed').length;
      setMessageBody(
        buildWhatsappCheckInMessage(activeBusiness, openCount, senderName)
      );
      setAttachmentUrl('');
      return;
    }

    if (templateKind === 'task') {
      const task =
        bizTasks.find((t) => t.id === selectedTaskId) ?? bizTasks[0] ?? null;
      if (task) {
        setMessageBody(
          buildWhatsappTaskUpdateMessage(activeBusiness, task, senderName)
        );
        setAttachmentUrl(task.deliverableUrl ?? '');
      } else {
        setMessageBody(
          `Hi ${activeBusiness.clientName},\n\nQuick task update for ${activeBusiness.name}: \n\n— ${senderName}`
        );
      }
      return;
    }

    if (templateKind === 'appointment') {
      const appt =
        bizAppointments.find((a) => a.id === selectedApptId) ??
        bizAppointments[0] ??
        null;
      if (appt) {
        setMessageBody(
          buildWhatsappAppointmentMessage(activeBusiness, appt, senderName)
        );
        setAttachmentUrl(appt.meetingLink ?? '');
      } else {
        setMessageBody(
          `Hi ${activeBusiness.clientName},\n\nWould you like to schedule a quick sync for ${activeBusiness.name} this week?\n\n— ${senderName}`
        );
      }
      return;
    }

    if (templateKind === 'payment') {
      const payment =
        bizPayments.find((p) => p.id === selectedPaymentId) ??
        bizPayments[0] ??
        null;
      setMessageBody(
        buildWhatsappPaymentReminderMessage(activeBusiness, payment, senderName)
      );
      setAttachmentUrl('');
    }
  }, [
    activeBusiness,
    templateKind,
    selectedTaskId,
    selectedApptId,
    selectedPaymentId,
    bizTasks,
    bizAppointments,
    bizPayments,
    senderName,
  ]);

  const linkedClientsCount = useMemo(
    () =>
      businesses.filter((b) => isValidWhatsappPhone(b.clientWhatsapp)).length,
    [businesses]
  );

  const filteredDirectory = useMemo(() => {
    const q = directorySearch.trim().toLowerCase();
    if (!q) return businesses;
    return businesses.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.clientName.toLowerCase().includes(q) ||
        b.clientEmail.toLowerCase().includes(q) ||
        (b.clientWhatsapp ?? '').toLowerCase().includes(q)
    );
  }, [businesses, directorySearch]);

  const fullMessageText = useMemo(() => {
    const trimmedBody = messageBody.trim();
    const trimmedUrl = attachmentUrl.trim();
    if (!trimmedUrl) return trimmedBody;
    if (trimmedBody.includes(trimmedUrl)) return trimmedBody;
    return `${trimmedBody}\n\nLink: ${trimmedUrl}`;
  }, [messageBody, attachmentUrl]);

  const activeWaUrl = useMemo(
    () =>
      activeBusiness
        ? buildWhatsappUrl(activeBusiness.clientWhatsapp, fullMessageText)
        : null,
    [activeBusiness, fullMessageText]
  );

  const handleSaveNumbers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness || savingPhone) return;
    setSavingPhone(true);
    try {
      await onUpdateBusinessWhatsapp(
        activeBusiness,
        sanitizeText(clientPhoneDraft, BLUEPRINT_LIMITS.phoneMax),
        sanitizeText(vaPhoneDraft, BLUEPRINT_LIMITS.phoneMax)
      );
      setEditingNumbers(false);
    } finally {
      setSavingPhone(false);
    }
  };

  const handleLogToPortal = async () => {
    if (
      !activeBusiness ||
      !onLogToClientMessages ||
      !messageBody.trim() ||
      loggingCopy
    ) {
      return;
    }
    setLoggingCopy(true);
    try {
      await onLogToClientMessages({
        businessId: activeBusiness.id,
        body: messageBody.trim(),
        messageType: templateKind === 'task' && attachmentUrl ? 'deliverable' : 'message',
        attachmentUrl: attachmentUrl.trim(),
        attachmentLabel:
          templateKind === 'task'
            ? bizTasks.find((t) => t.id === selectedTaskId)?.title ?? 'Deliverable'
            : 'WhatsApp Follow-up Link',
        taskId: templateKind === 'task' ? selectedTaskId : '',
      });
    } finally {
      setLoggingCopy(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600';

  return (
    <div className="space-y-6">
      {/* Top VA WhatsApp Profile Banner */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-900/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <MessageCircle className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              WhatsApp Client Messaging
            </h1>
            <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
              <span>
                Your VA WhatsApp:{' '}
                <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {myVaPhone || 'Not set'}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {linkedClientsCount}/{businesses.length} clients linked
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0 w-full sm:w-auto">
          <button
            type="button"
            onClick={onOpenMyContact}
            className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap"
          >
            <UserCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            {myVaPhone ? 'Update My WhatsApp' : 'Set My WhatsApp #'}
          </button>
        </div>
      </section>

      {businesses.length === 0 ? (
        <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg p-10 text-center">
          <MessageCircle className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto" />
          <h2 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Add a Client to Start WhatsApp Messaging
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Once you add a client business with their international WhatsApp number (e.g. +254712345678), you can launch pre-filled task, meeting, and invoice chats in one click.
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: WhatsApp Message Composer */}
          <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-6 space-y-5 h-fit">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Compose WhatsApp Message
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Opens directly in WhatsApp App or WhatsApp Web with your pre-filled note
                </p>
              </div>
              {activeBusiness && (
                <button
                  type="button"
                  onClick={() => {
                    setClientPhoneDraft(activeBusiness.clientWhatsapp ?? '');
                    setVaPhoneDraft(
                      activeBusiness.vaWhatsapp || myVaPhone || ''
                    );
                    setEditingNumbers((prev) => !prev);
                  }}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
                >
                  <Phone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  {editingNumbers
                    ? 'Hide Phone Setup'
                    : activeBusiness.clientWhatsapp
                      ? 'Edit WhatsApp #'
                      : 'Add Client WhatsApp #'}
                </button>
              )}
            </div>

            {/* Client Business Picker */}
            <div>
              <label
                htmlFor="whatsapp-client-select"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Client Business
              </label>
              <select
                id="whatsapp-client-select"
                value={activeBusiness?.id ?? ''}
                onChange={(e) => setActiveBizId(e.target.value)}
                className={inputClass}
              >
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} · {b.clientName}{' '}
                    {isValidWhatsappPhone(b.clientWhatsapp)
                      ? `(${b.clientWhatsapp})`
                      : '— No WhatsApp #'}
                  </option>
                ))}
              </select>
            </div>

            {/* Inline WhatsApp Number Setup */}
            {activeBusiness && editingNumbers && (
              <form
                onSubmit={handleSaveNumbers}
                className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="wa-client-phone"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Client WhatsApp Number
                    </label>
                    <input
                      id="wa-client-phone"
                      type="tel"
                      maxLength={BLUEPRINT_LIMITS.phoneMax}
                      value={clientPhoneDraft}
                      onChange={(e) => setClientPhoneDraft(e.target.value)}
                      placeholder="+254712345678"
                      className={`${inputClass} font-mono tabular-nums`}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="wa-va-phone"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Your VA WhatsApp (Shown on Client Portal)
                    </label>
                    <input
                      id="wa-va-phone"
                      type="tel"
                      maxLength={BLUEPRINT_LIMITS.phoneMax}
                      value={vaPhoneDraft}
                      onChange={(e) => setVaPhoneDraft(e.target.value)}
                      placeholder={myVaPhone || '+254712345678'}
                      className={`${inputClass} font-mono tabular-nums`}
                    />
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Include country code without spaces or extra text (e.g., +254712345678 or +14155550123).
                  </span>
                  <button
                    type="submit"
                    disabled={savingPhone}
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md disabled:opacity-50 whitespace-nowrap"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {savingPhone ? 'Saving...' : 'Save Numbers'}
                  </button>
                </div>
              </form>
            )}

            {/* Message Template Type */}
            <div>
              <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                Message Template
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {(
                  [
                    { id: 'checkin', label: 'Quick Check-In' },
                    { id: 'task', label: 'Task Update' },
                    { id: 'appointment', label: 'Meeting Reminder' },
                    { id: 'payment', label: 'Payment Reminder' },
                    { id: 'custom', label: 'Custom' },
                  ] as const
                ).map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setTemplateKind(tpl.id)}
                    className={`min-h-[44px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                      templateKind === tpl.id
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Context Item Selector */}
            {templateKind === 'task' && bizTasks.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Select Task
                </label>
                <select
                  value={selectedTaskId}
                  onChange={(e) => setSelectedTaskId(e.target.value)}
                  className={inputClass}
                >
                  {bizTasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} ({formatTaskStatusLabel(t.status)})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {templateKind === 'appointment' && bizAppointments.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Select Appointment
                </label>
                <select
                  value={selectedApptId}
                  onChange={(e) => setSelectedApptId(e.target.value)}
                  className={inputClass}
                >
                  {bizAppointments.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title} · {a.scheduledDate} {a.scheduledTime}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {templateKind === 'payment' && bizPayments.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Select Invoice / Payment
                </label>
                <select
                  value={selectedPaymentId}
                  onChange={(e) => setSelectedPaymentId(e.target.value)}
                  className={inputClass}
                >
                  {bizPayments.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.serviceName} · {formatCurrencyAmount(p.amount, p.currency)} ({p.status})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Message Editor */}
            <div>
              <label
                htmlFor="whatsapp-message-body"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                WhatsApp Message Text
              </label>
              <textarea
                id="whatsapp-message-body"
                rows={6}
                maxLength={BLUEPRINT_LIMITS.messageBodyMax}
                value={messageBody}
                onChange={(e) => {
                  setTemplateKind('custom');
                  setMessageBody(e.target.value);
                }}
                placeholder="Write your WhatsApp message..."
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="whatsapp-attachment-url"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Optional Link (Deliverable, Meeting URL, or Portal Link)
              </label>
              <input
                id="whatsapp-attachment-url"
                type="url"
                maxLength={BLUEPRINT_LIMITS.urlMax}
                value={attachmentUrl}
                onChange={(e) => setAttachmentUrl(e.target.value)}
                placeholder="https://..."
                className={inputClass}
              />
            </div>

            {/* Action Buttons */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              {activeWaUrl ? (
                <a
                  href={activeWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  Open in WhatsApp
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingNumbers(true)}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 rounded-md transition-colors whitespace-nowrap"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Add Client WhatsApp # to Send
                </button>
              )}

              {onLogToClientMessages && activeBusiness && (
                <button
                  type="button"
                  disabled={!messageBody.trim() || loggingCopy}
                  onClick={handleLogToPortal}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  {loggingCopy ? 'Saving Copy...' : 'Also Log to Client Portal'}
                </button>
              )}
            </div>
          </section>

          {/* Right: Client WhatsApp Directory */}
          <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
            <div className="px-4 sm:px-5 py-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Client WhatsApp Directory
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  One-click WhatsApp chats across all client accounts
                </p>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={directorySearch}
                  onChange={(e) => setDirectorySearch(e.target.value)}
                  placeholder="Search clients or phone..."
                  className="w-full min-h-[44px] sm:min-h-0 pl-8 pr-3 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            {filteredDirectory.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                No clients match "{directorySearch}".
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredDirectory.map((biz) => {
                  const quickUrl = buildWhatsappUrl(biz.clientWhatsapp);
                  const isSelected = activeBusiness?.id === biz.id;
                  return (
                    <div
                      key={biz.id}
                      className={`p-4 flex items-center justify-between gap-3 transition-colors ${
                        isSelected
                          ? 'bg-emerald-50/45 dark:bg-emerald-950/20'
                          : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveBizId(biz.id)}
                        className="flex items-start gap-3 min-w-0 text-left flex-1"
                      >
                        <Avatar src={biz.avatarUrl} name={biz.name} size="sm" />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {biz.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {biz.clientName}
                          </div>
                          <div className="mt-1 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 truncate">
                            {biz.clientWhatsapp ? (
                              biz.clientWhatsapp
                            ) : (
                              <span className="font-sans text-slate-400 dark:text-slate-500">
                                No WhatsApp # saved
                              </span>
                            )}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {quickUrl ? (
                          <a
                            href={quickUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-md whitespace-nowrap transition-colors"
                            title={`Chat with ${biz.clientName} on WhatsApp`}
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            Chat
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveBizId(biz.id);
                              setClientPhoneDraft('');
                              setVaPhoneDraft(biz.vaWhatsapp || myVaPhone || '');
                              setEditingNumbers(true);
                            }}
                            className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap transition-colors"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            Add #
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
      )}
    </div>
  );
}
