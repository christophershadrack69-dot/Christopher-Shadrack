import {
  Check,
  ExternalLink,
  Mail,
  MessageCircle,
  MessageSquare,
  PackageCheck,
  Send,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { buildWhatsappUrl } from '../lib/whatsapp';
import {
  formatTaskStatusLabel,
  type Business,
  type ClientMessage,
  type MessageType,
  type Task,
} from '../types';

interface ClientMessagesViewProps {
  mode: 'va' | 'client';
  businesses: Business[];
  selectedBusinessId?: string;
  messages: ClientMessage[];
  tasks: Task[];
  onSendMessage: (payload: {
    businessId: string;
    body: string;
    messageType: MessageType;
    attachmentUrl: string;
    attachmentLabel: string;
    taskId: string;
  }) => Promise<void>;
  onMarkRead: (message: ClientMessage) => Promise<void>;
  onEmailClient?: (biz: Business, body: string, attachmentUrl?: string) => void;
}

function formatMessageTime(ts?: { toDate?: () => Date }): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Just now';
  try {
    return ts.toDate().toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Recent';
  }
}

export function ClientMessagesView({
  mode,
  businesses,
  selectedBusinessId,
  messages,
  tasks,
  onSendMessage,
  onMarkRead,
  onEmailClient,
}: ClientMessagesViewProps) {
  const [activeBizId, setActiveBizId] = useState<string>(
    selectedBusinessId ?? businesses[0]?.id ?? ''
  );

  useEffect(() => {
    if (selectedBusinessId) {
      setActiveBizId(selectedBusinessId);
    } else if (!activeBizId && businesses.length > 0) {
      setActiveBizId(businesses[0].id);
    }
  }, [selectedBusinessId, businesses, activeBizId]);

  const activeBiz = useMemo(
    () =>
      businesses.find((b) => b.id === (selectedBusinessId ?? activeBizId)) ??
      businesses[0] ??
      null,
    [businesses, selectedBusinessId, activeBizId]
  );

  const [body, setBody] = useState('');
  const [messageType, setMessageType] = useState<MessageType>('message');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [attachmentLabel, setAttachmentLabel] = useState('');
  const [taskId, setTaskId] = useState('');
  const [sending, setSending] = useState(false);

  const bizTasks = useMemo(
    () =>
      activeBiz
        ? tasks.filter(
            (t) => t.businessId === activeBiz.id && t.status !== 'Archive'
          )
        : [],
    [tasks, activeBiz]
  );

  const incomingRole = mode === 'va' ? 'client' : 'va';

  const sortedBusinesses = useMemo(() => {
    return businesses.slice().sort((a, b) => {
      const aUnread = messages.filter(
        (m) => m.businessId === a.id && m.senderRole === 'client' && !m.readByRecipient
      ).length;
      const bUnread = messages.filter(
        (m) => m.businessId === b.id && m.senderRole === 'client' && !m.readByRecipient
      ).length;
      return bUnread - aUnread;
    });
  }, [businesses, messages]);

  const threadMessages = useMemo(() => {
    const scoped = activeBiz
      ? messages.filter((m) => m.businessId === activeBiz.id)
      : messages;
    return scoped.slice().sort((a, b) => {
      const aUnread = a.senderRole === incomingRole && !a.readByRecipient ? 1 : 0;
      const bUnread = b.senderRole === incomingRole && !b.readByRecipient ? 1 : 0;
      return bUnread - aUnread;
    });
  }, [messages, activeBiz, incomingRole]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBiz || !body.trim() || sending) return;
    setSending(true);
    try {
      await onSendMessage({
        businessId: activeBiz.id,
        body,
        messageType: mode === 'va' ? messageType : 'message',
        attachmentUrl,
        attachmentLabel,
        taskId,
      });
      setBody('');
      setAttachmentUrl('');
      setAttachmentLabel('');
      setTaskId('');
      setMessageType('message');
    } finally {
      setSending(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600';

  if (!activeBiz) {
    return (
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-10 text-center">
        <MessageSquare className="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto" />
        <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
          No Client Workspace Selected
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Add a client business to exchange real-time messages and deliver completed work.
        </p>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {mode === 'va' && !selectedBusinessId && sortedBusinesses.length > 1 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3 flex items-center gap-2 flex-wrap">
          {sortedBusinesses.map((biz) => {
            const unread = messages.filter(
              (m) =>
                m.businessId === biz.id &&
                m.senderRole === 'client' &&
                !m.readByRecipient
            ).length;
            const isSelected = activeBiz.id === biz.id;
            return (
              <button
                key={biz.id}
                type="button"
                onClick={() => setActiveBizId(biz.id)}
                className={`min-h-[44px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                  isSelected
                    ? 'bg-blue-600 text-white'
                    : unread > 0
                      ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-300 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {biz.name}
                {unread > 0 ? ` (${unread} new)` : ''}
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 sm:p-6 h-fit">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {mode === 'va'
              ? `Message or Deliver Work · ${activeBiz.name}`
              : 'Message Your Assistant'}
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {mode === 'va'
              ? `Direct private thread with ${activeBiz.clientName} (${activeBiz.clientEmail}).`
              : 'Ask questions, share links, or follow up on tasks and completed deliverables in real time.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'va' && (
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setMessageType('message')}
                  className={`min-h-[44px] sm:min-h-0 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    messageType === 'message'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Direct Message
                </button>
                <button
                  type="button"
                  onClick={() => setMessageType('deliverable')}
                  className={`min-h-[44px] sm:min-h-0 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    messageType === 'deliverable'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Work Deliverable
                </button>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {messageType === 'deliverable'
                  ? 'Delivery Handover Note'
                  : 'Message'}
              </label>
              <textarea
                rows={4}
                required
                maxLength={3000}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={
                  messageType === 'deliverable'
                    ? 'Summarize what was completed and any next steps for the client...'
                    : 'Write a message...'
                }
                className={inputClass}
              />
            </div>

            {bizTasks.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Related Task (Optional)
                </label>
                <select
                  value={taskId}
                  onChange={(e) => setTaskId(e.target.value)}
                  className={inputClass}
                >
                  <option value="">General conversation</option>
                  {bizTasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} ({formatTaskStatusLabel(t.status)})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Deliverable / File Link
                </label>
                <input
                  type="url"
                  maxLength={500}
                  value={attachmentUrl}
                  onChange={(e) => setAttachmentUrl(e.target.value)}
                  placeholder="https://docs.google.com/..."
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Link Title (Optional)
                </label>
                <input
                  type="text"
                  maxLength={140}
                  value={attachmentLabel}
                  onChange={(e) => setAttachmentLabel(e.target.value)}
                  placeholder="e.g., Q4 KPI Report"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="submit"
                disabled={sending}
                className="w-full sm:w-auto sm:flex-1 min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors disabled:opacity-50"
              >
                {messageType === 'deliverable' ? (
                  <PackageCheck className="w-3.5 h-3.5" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                {sending
                  ? 'Sending...'
                  : messageType === 'deliverable'
                    ? 'Send Deliverable to Portal'
                    : 'Send Message'}
              </button>

              {mode === 'va' && onEmailClient && (
                <button
                  type="button"
                  disabled={!body.trim()}
                  onClick={() => onEmailClient(activeBiz, body, attachmentUrl)}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap disabled:opacity-50"
                >
                  <Mail className="w-3.5 h-3.5" />
                  Email via Gmail
                </button>
              )}

              {(() => {
                const targetPhone =
                  mode === 'va' ? activeBiz.clientWhatsapp : activeBiz.vaWhatsapp;
                const combinedText = [
                  body.trim() ||
                    (mode === 'va'
                      ? `Hi ${activeBiz.clientName}, quick update on ${activeBiz.name}.`
                      : `Hi, reaching out regarding ${activeBiz.name}.`),
                  attachmentUrl.trim() ? `Link: ${attachmentUrl.trim()}` : '',
                ]
                  .filter(Boolean)
                  .join('\n\n');
                const waUrl = buildWhatsappUrl(targetPhone, combinedText);
                if (!waUrl) return null;
                return (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-md whitespace-nowrap transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>
                );
              })()}
            </div>
          </form>
        </section>

        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Conversation &amp; Delivered Work ({threadMessages.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Private real-time channel for {activeBiz.name}
              </p>
            </div>
          </div>

          {threadMessages.length === 0 ? (
            <div className="p-10 text-center">
              <MessageSquare className="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto" />
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                No messages or deliverables shared yet. Start the conversation on the left.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {threadMessages.map((msg) => {
                const isIncoming = msg.senderRole === incomingRole;
                const isUnread = isIncoming && !msg.readByRecipient;
                return (
                  <article
                    key={msg.id}
                    className={`p-5 space-y-2.5 transition-colors ${
                      isUnread
                        ? 'bg-blue-50/55 dark:bg-blue-950/30'
                        : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {msg.senderName}
                        </span>
                        {isUnread && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-blue-700 dark:text-blue-400">
                              Unread
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>
                          {msg.senderRole === 'va' ? 'Virtual Assistant' : 'Client'}
                        </span>
                        {msg.messageType === 'deliverable' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                              Work Deliverable
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatMessageTime(msg.createdAt)}
                        </span>
                      </div>

                      {isUnread && (
                        <button
                          type="button"
                          onClick={() => onMarkRead(msg)}
                          className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-md whitespace-nowrap shrink-0"
                        >
                          <Check className="w-3 h-3" />
                          Mark Read
                        </button>
                      )}
                    </div>

                    {msg.taskTitle && (
                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Task: {msg.taskTitle}
                      </div>
                    )}

                    <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-line leading-relaxed">
                      {msg.body}
                    </p>

                    {msg.attachmentUrl && /^https?:\/\//i.test(msg.attachmentUrl) && (
                      <div className="pt-1">
                        <a
                          href={msg.attachmentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-md transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          {msg.attachmentLabel || 'Open Deliverable Link'}
                        </a>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
