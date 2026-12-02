import {
  ClipboardPlus,
  FileEdit,
  Inbox,
  Mail,
  Plus,
  RefreshCw,
  Reply,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  fetchGmailProfile,
  GmailAuthExpiredError,
  listGmailMessages,
  type GmailMessageSummary,
  type GmailProfileInfo,
} from '../lib/gmail';
import type { Business } from '../types';
import type { PendingGmailAction } from './GmailConfirmModal';
import { GoogleSignInButton } from './GoogleSignInButton';

interface GmailInboxViewProps {
  accessToken: string | null;
  tokenExpired?: boolean;
  businesses: Business[];
  scopedBusiness?: Business | null;
  onConnectGmail: () => Promise<void>;
  onTokenExpired: () => void;
  onRequestGmailAction: (action: PendingGmailAction) => void;
  onCreateTaskFromEmail: (msg: GmailMessageSummary, businessId?: string) => void;
  onCreateNeedFromEmail: (msg: GmailMessageSummary, businessId?: string) => void;
}

function extractSenderEmail(fromHeader: string): string {
  const bracketMatch = fromHeader.match(/<([^>]+)>/);
  if (bracketMatch && bracketMatch[1]) {
    return bracketMatch[1].trim().toLowerCase();
  }
  return fromHeader.trim().toLowerCase();
}

export function GmailInboxView({
  accessToken,
  tokenExpired = false,
  businesses,
  scopedBusiness,
  onConnectGmail,
  onTokenExpired,
  onRequestGmailAction,
  onCreateTaskFromEmail,
  onCreateNeedFromEmail,
}: GmailInboxViewProps) {
  const [profile, setProfile] = useState<GmailProfileInfo | null>(null);
  const [messages, setMessages] = useState<GmailMessageSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filterBusinessId, setFilterBusinessId] = useState<string>(
    scopedBusiness?.id ?? ''
  );
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    if (scopedBusiness?.id) {
      setFilterBusinessId(scopedBusiness.id);
    }
  }, [scopedBusiness?.id]);

  const loadInbox = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const biz = businesses.find((b) => b.id === filterBusinessId);
      const queryParts: string[] = [];
      if (biz) {
        queryParts.push(`(from:${biz.clientEmail} OR to:${biz.clientEmail})`);
      }
      if (searchText.trim()) {
        queryParts.push(searchText.trim());
      }
      const [prof, msgs] = await Promise.all([
        fetchGmailProfile(accessToken),
        listGmailMessages(accessToken, {
          q: queryParts.join(' '),
          maxResults: 15,
        }),
      ]);
      setProfile(prof);
      setMessages(msgs);
      setSelectedId((prev) =>
        prev && msgs.some((m) => m.id === prev) ? prev : msgs[0]?.id ?? null
      );
    } catch (err) {
      if (err instanceof GmailAuthExpiredError) {
        onTokenExpired();
      }
      setError(err instanceof Error ? err.message : 'Unable to load Gmail messages.');
    } finally {
      setLoading(false);
    }
  }, [accessToken, businesses, filterBusinessId, searchText, onTokenExpired]);

  useEffect(() => {
    if (accessToken) {
      void loadInbox();
    }
  }, [accessToken, loadInbox]);

  if (!accessToken) {
    return (
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-8 sm:p-10 text-center max-w-xl mx-auto">
        <Mail className="w-9 h-9 text-blue-700 dark:text-blue-400 mx-auto" />
        <h2 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">
          {tokenExpired ? 'Reconnect Google to Sync Gmail' : 'Connect Your Gmail Workspace'}
        </h2>
        {tokenExpired && (
          <div className="mt-3 px-3.5 py-2.5 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-800 dark:text-amber-300">
            Your in-memory Google access token expired or cleared after a page refresh. Reconnect to resume reading and sending emails.
          </div>
        )}
        <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          Authorize Gmail access to view client email threads, convert incoming messages into tracked tasks or client needs, and send status updates directly from your Gmail address.
        </p>
        <div className="mt-6 flex justify-center">
          <GoogleSignInButton
            disabled={connecting}
            label={
              connecting
                ? 'Connecting...'
                : tokenExpired
                  ? 'Reconnect Google'
                  : 'Connect Gmail'
            }
            onClick={async () => {
              setConnecting(true);
              try {
                await onConnectGmail();
              } finally {
                setConnecting(false);
              }
            }}
          />
        </div>
      </section>
    );
  }

  const selectedMessage = messages.find((m) => m.id === selectedId) ?? null;
  const matchedBusinessForMessage = selectedMessage
    ? businesses.find((b) => {
        const sender = extractSenderEmail(selectedMessage.from);
        const recipients = selectedMessage.to.toLowerCase();
        return (
          sender === b.clientEmail.toLowerCase() ||
          recipients.includes(b.clientEmail.toLowerCase())
        );
      })
    : undefined;

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-wrap min-w-0">
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void loadInbox();
              }}
              placeholder="Search Gmail messages..."
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-md w-full bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {!scopedBusiness && (
            <select
              value={filterBusinessId}
              onChange={(e) => setFilterBusinessId(e.target.value)}
              aria-label="Filter Gmail by client business"
              className="w-full sm:w-auto max-w-full text-xs border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="">All Gmail Messages</option>
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.clientEmail})
                </option>
              ))}
            </select>
          )}

          {profile && (
            <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
              Connected:{' '}
              <span className="font-medium text-slate-700 dark:text-slate-200">
                {profile.emailAddress}
              </span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            onClick={() => void loadInbox()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              const targetBiz =
                businesses.find((b) => b.id === filterBusinessId) ?? scopedBusiness;
              onRequestGmailAction({
                actionType: 'send_email',
                to: targetBiz?.clientEmail ?? '',
                subject: targetBiz ? `[${targetBiz.name}] Quick Update` : '',
                body: targetBiz ? `Hi ${targetBiz.clientName},\n\n` : '',
                contextLabel:
                  'Compose a new email to send via your connected Gmail account.',
              });
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            Compose Email
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs rounded-md px-4 py-3 flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadInbox()}
            className="font-semibold underline ml-4"
          >
            Retry
          </button>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[480px]">
        <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800 max-h-[600px] overflow-y-auto">
          {loading && messages.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Loading Gmail threads...
            </div>
          ) : messages.length === 0 ? (
            <div className="p-8 text-center">
              <Inbox className="w-7 h-7 text-slate-400 dark:text-slate-500 mx-auto" />
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                No Gmail messages matched this filter.
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <button
                key={msg.id}
                type="button"
                onClick={() => setSelectedId(msg.id)}
                className={`w-full text-left p-4 transition-colors ${
                  selectedId === msg.id
                    ? 'bg-blue-50/70 dark:bg-blue-950/40'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-xs truncate ${
                      msg.unread
                        ? 'font-bold text-slate-900 dark:text-slate-100'
                        : 'font-medium text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {msg.from}
                  </span>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono tabular-nums shrink-0">
                    {msg.date ? new Date(msg.date).toLocaleDateString() : ''}
                  </span>
                </div>
                <div
                  className={`mt-1 text-sm truncate ${
                    msg.unread
                      ? 'font-semibold text-slate-900 dark:text-slate-100'
                      : 'font-medium text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {msg.subject}
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                  {msg.snippet}
                </div>
              </button>
            ))
          )}
        </div>

        <div className="lg:col-span-7 p-6 flex flex-col justify-between">
          {!selectedMessage ? (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
              Select an email to read details, reply, or convert it into a task.
            </div>
          ) : (
            <div className="space-y-5">
              <div className="border-b border-slate-200 dark:border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {selectedMessage.subject}
                  </h3>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 space-y-0.5">
                    <div>From: {selectedMessage.from}</div>
                    {selectedMessage.to && <div>To: {selectedMessage.to}</div>}
                    {selectedMessage.date && <div>Date: {selectedMessage.date}</div>}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <button
                    type="button"
                    onClick={() =>
                      onCreateTaskFromEmail(
                        selectedMessage,
                        matchedBusinessForMessage?.id ?? filterBusinessId
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-md whitespace-nowrap"
                  >
                    <ClipboardPlus className="w-3.5 h-3.5" />
                    To Task
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onCreateNeedFromEmail(
                        selectedMessage,
                        matchedBusinessForMessage?.id ?? filterBusinessId
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    To Need
                  </button>
                </div>
              </div>

              <div className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed max-h-[340px] overflow-y-auto">
                {selectedMessage.bodyText || selectedMessage.snippet}
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onRequestGmailAction({
                        actionType: 'send_email',
                        to: extractSenderEmail(selectedMessage.from),
                        subject: selectedMessage.subject.startsWith('Re:')
                          ? selectedMessage.subject
                          : `Re: ${selectedMessage.subject}`,
                        body: `\n\n--- Original Message ---\n${selectedMessage.snippet}`,
                        threadId: selectedMessage.threadId,
                        contextLabel: `Replying in thread "${selectedMessage.subject}" via Gmail.`,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
                  >
                    <Reply className="w-3.5 h-3.5" />
                    Reply via Gmail
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onRequestGmailAction({
                        actionType: 'create_draft',
                        to: extractSenderEmail(selectedMessage.from),
                        subject: selectedMessage.subject.startsWith('Re:')
                          ? selectedMessage.subject
                          : `Re: ${selectedMessage.subject}`,
                        body: '',
                        threadId: selectedMessage.threadId,
                        contextLabel: `Save a reply draft in Gmail for "${selectedMessage.subject}".`,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md whitespace-nowrap"
                  >
                    <FileEdit className="w-3.5 h-3.5" />
                    Save Draft
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onRequestGmailAction({
                      actionType: 'trash_message',
                      to: selectedMessage.from,
                      subject: selectedMessage.subject,
                      body: '',
                      messageId: selectedMessage.id,
                      contextLabel:
                        'This will move the selected email to your Gmail Trash folder.',
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/60 rounded-md whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Move to Trash
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
