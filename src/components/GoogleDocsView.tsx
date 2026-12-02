import {
  ExternalLink,
  FilePlus2,
  FileText,
  ListPlus,
  RefreshCw,
  Search,
  Send,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  getGoogleDoc,
  GoogleDocsAuthExpiredError,
  listGoogleDocs,
  type GoogleDocDetail,
  type GoogleDocSummary,
} from '../lib/docs';
import type { Business, MessageType } from '../types';
import type { PendingDocsAction } from './DocsConfirmModal';
import { GoogleSignInButton } from './GoogleSignInButton';

const DOC_TEMPLATES = [
  {
    id: 'blank',
    label: 'Blank Document',
    titleSuffix: 'Notes',
    body: '',
  },
  {
    id: 'sop',
    label: 'Client SOP',
    titleSuffix: 'Standard Operating Procedure',
    body: '1. Objective\n\n2. Tools & Access Required\n\n3. Step-by-Step Workflow\n\n4. Quality Checklist & Delivery Cadence',
  },
  {
    id: 'social_brief',
    label: 'Social Content Brief',
    titleSuffix: 'Social Media Content Brief',
    body: 'Campaign Goals:\n\nTarget Platforms:\n\nContent Pillars & Tone:\n\nWeekly Publishing Cadence:\n\nApproval Workflow:',
  },
  {
    id: 'monthly_report',
    label: 'Monthly Summary Report',
    titleSuffix: 'Monthly Executive Report',
    body: 'Completed Deliverables:\n\nKey Wins & Metrics:\n\nRetainer Hours Summary:\n\nPriorities for Next Month:',
  },
] as const;

interface GoogleDocsViewProps {
  accessToken: string | null;
  tokenExpired?: boolean;
  businesses: Business[];
  scopedBusiness?: Business | null;
  refreshKey?: number;
  onConnectGoogle: () => Promise<void>;
  onTokenExpired: () => void;
  onRequestDocsAction: (action: PendingDocsAction) => void;
  onCreateTaskFromDoc: (doc: GoogleDocDetail, businessId?: string) => void;
  onShareDocToClientPortal?: (payload: {
    businessId: string;
    body: string;
    messageType: MessageType;
    attachmentUrl: string;
    attachmentLabel: string;
    taskId: string;
  }) => Promise<void>;
}

export function GoogleDocsView({
  accessToken,
  tokenExpired = false,
  businesses,
  scopedBusiness,
  refreshKey = 0,
  onConnectGoogle,
  onTokenExpired,
  onRequestDocsAction,
  onCreateTaskFromDoc,
  onShareDocToClientPortal,
}: GoogleDocsViewProps) {
  const [docs, setDocs] = useState<GoogleDocSummary[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [docDetail, setDocDetail] = useState<GoogleDocDetail | null>(null);
  const [loadingList, setLoadingList] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  // Append text composer
  const [appendDraft, setAppendDraft] = useState('');

  // Share to client portal selector
  const [shareBizId, setShareBizId] = useState(
    scopedBusiness?.id || businesses[0]?.id || ''
  );
  const [sharingDoc, setSharingDoc] = useState(false);
  const [sharedFeedback, setSharedFeedback] = useState<string | null>(null);

  // New Doc quick drawer/panel
  const [createOpen, setCreateOpen] = useState(false);
  const [newDocBizId, setNewDocBizId] = useState(
    scopedBusiness?.id || businesses[0]?.id || ''
  );
  const [newDocTemplateId, setNewDocTemplateId] = useState<string>('sop');
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocBody, setNewDocBody] = useState<string>(DOC_TEMPLATES[1].body);

  useEffect(() => {
    if (scopedBusiness?.id) {
      setShareBizId(scopedBusiness.id);
      setNewDocBizId(scopedBusiness.id);
    } else if (!shareBizId && businesses[0]?.id) {
      setShareBizId(businesses[0].id);
      setNewDocBizId(businesses[0].id);
    }
  }, [scopedBusiness?.id, businesses, shareBizId]);

  const loadDocs = useCallback(async () => {
    if (!accessToken) return;
    setLoadingList(true);
    setErrorMsg(null);
    try {
      const effectiveQuery =
        activeSearch || (scopedBusiness ? scopedBusiness.name : '');
      const list = await listGoogleDocs(accessToken, effectiveQuery);
      setDocs(list);
      if (list.length > 0 && (!selectedDocId || !list.some((d) => d.id === selectedDocId))) {
        setSelectedDocId(list[0].id);
      } else if (list.length === 0) {
        setSelectedDocId(null);
        setDocDetail(null);
      }
    } catch (err) {
      if (err instanceof GoogleDocsAuthExpiredError) {
        onTokenExpired();
      }
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to load Google Docs.'
      );
    } finally {
      setLoadingList(false);
    }
  }, [accessToken, activeSearch, scopedBusiness, selectedDocId, onTokenExpired]);

  useEffect(() => {
    if (!accessToken) return;
    void loadDocs();
  }, [accessToken, refreshKey, loadDocs]);

  useEffect(() => {
    if (!accessToken || !selectedDocId) {
      setDocDetail(null);
      return;
    }
    let cancelled = false;
    setLoadingDetail(true);
    getGoogleDoc(accessToken, selectedDocId)
      .then((detail) => {
        if (!cancelled) {
          setDocDetail(detail);
          setErrorMsg(null);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof GoogleDocsAuthExpiredError) {
          onTokenExpired();
        }
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to read Google Doc.'
        );
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });
    return () => {
      cancelled = true;
    };
  }, [accessToken, selectedDocId, refreshKey, onTokenExpired]);

  const handleConnect = async () => {
    setConnecting(true);
    try {
      await onConnectGoogle();
    } finally {
      setConnecting(false);
    }
  };

  const applyTemplate = (templateId: string, bizId: string) => {
    setNewDocTemplateId(templateId);
    const tpl =
      DOC_TEMPLATES.find((t) => t.id === templateId) ?? DOC_TEMPLATES[0];
    const biz = businesses.find((b) => b.id === bizId);
    setNewDocTitle(
      biz ? `${biz.name} — ${tpl.titleSuffix}` : `Client ${tpl.titleSuffix}`
    );
    setNewDocBody(tpl.body);
  };

  const openCreateForm = () => {
    const targetBizId = scopedBusiness?.id || newDocBizId || businesses[0]?.id || '';
    setNewDocBizId(targetBizId);
    applyTemplate('sop', targetBizId);
    setCreateOpen(true);
  };

  const handleRequestCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocTitle.trim()) return;
    onRequestDocsAction({
      actionType: 'create_doc',
      title: newDocTitle.trim(),
      content: newDocBody,
      contextLabel: 'Create a new Google Doc in your connected Google Drive.',
    });
    setCreateOpen(false);
  };

  const handleRequestAppend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docDetail || !appendDraft.trim()) return;
    onRequestDocsAction({
      actionType: 'append_doc',
      documentId: docDetail.documentId,
      title: docDetail.title,
      content: appendDraft.trim(),
      contextLabel: `Append new text to "${docDetail.title}" in Google Docs.`,
    });
    setAppendDraft('');
  };

  const handleShareDoc = async () => {
    if (!docDetail || !onShareDocToClientPortal || !shareBizId || sharingDoc) {
      return;
    }
    setSharingDoc(true);
    setSharedFeedback(null);
    try {
      await onShareDocToClientPortal({
        businessId: shareBizId,
        body: `Shared Google Doc deliverable: ${docDetail.title}`,
        messageType: 'deliverable',
        attachmentUrl: docDetail.webViewLink,
        attachmentLabel: docDetail.title,
        taskId: '',
      });
      const bizName = businesses.find((b) => b.id === shareBizId)?.name || 'client';
      setSharedFeedback(`Shared doc link to ${bizName} portal`);
    } finally {
      setSharingDoc(false);
    }
  };

  if (!accessToken) {
    return (
      <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-8 text-center space-y-4 max-w-xl mx-auto">
        <FileText className="w-9 h-9 text-blue-600 dark:text-blue-400 mx-auto" />
        <div className="max-w-md mx-auto space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {tokenExpired
              ? 'Reconnect Google to Sync Docs & Drive'
              : 'Connect Google Docs & Google Drive'}
          </h2>
          {tokenExpired && (
            <div className="px-3.5 py-2.5 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-800 dark:text-amber-300">
              Your in-memory Google access token expired or cleared after a page refresh. Click Reconnect Google to access Docs &amp; Drive.
            </div>
          )}
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Authorize Google Docs &amp; Drive access to browse, create, read, and update client SOPs, content briefs, and deliverable documents directly inside Deskline.
          </p>
        </div>
        <div className="flex justify-center">
          <GoogleSignInButton
            onClick={handleConnect}
            disabled={connecting}
            label={
              connecting
                ? 'Connecting...'
                : tokenExpired
                  ? 'Reconnect Google'
                  : 'Connect Google Docs'
            }
          />
        </div>
      </section>
    );
  }

  const inputClass =
    'w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600';

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {scopedBusiness
                ? `${scopedBusiness.name} · Google Docs`
                : 'Google Docs & Client SOPs'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Create briefs, inspect client documents, append updates, and attach deliverables to client portals.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setActiveSearch(searchInput);
            }}
            className="flex items-center gap-1.5"
          >
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search docs..."
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 w-44 sm:w-56"
              />
            </div>
            <button
              type="submit"
              className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md"
            >
              Search
            </button>
          </form>

          <button
            type="button"
            onClick={() => void loadDocs()}
            disabled={loadingList}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            New Google Doc
          </button>
        </div>
      </section>

      {errorMsg && (
        <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-3">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={handleConnect}
            className="px-2.5 py-1 font-semibold bg-white dark:bg-slate-900 border border-red-200 dark:border-red-800 rounded"
          >
            Reconnect Google
          </button>
        </div>
      )}

      {/* New Doc Composer Card */}
      {createOpen && (
        <section className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900/70 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Create New Client Google Doc
            </h3>
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Close
            </button>
          </div>

          <form onSubmit={handleRequestCreate} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {businesses.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Client Context
                  </label>
                  <select
                    value={newDocBizId}
                    disabled={Boolean(scopedBusiness)}
                    onChange={(e) => {
                      setNewDocBizId(e.target.value);
                      applyTemplate(newDocTemplateId, e.target.value);
                    }}
                    className={inputClass}
                  >
                    <option value="">General / Internal</option>
                    {businesses.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Template
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {DOC_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => applyTemplate(tpl.id, newDocBizId)}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded border ${
                        newDocTemplateId === tpl.id
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Document Title *
              </label>
              <input
                type="text"
                required
                maxLength={200}
                value={newDocTitle}
                onChange={(e) => setNewDocTitle(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Initial Sections / Content
              </label>
              <textarea
                rows={5}
                value={newDocBody}
                onChange={(e) => setNewDocBody(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                Review &amp; Create Google Doc
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Two-Pane Browser + Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left List */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Google Docs ({docs.length})
            </span>
            {activeSearch && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setActiveSearch('');
                }}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
              >
                Clear filter
              </button>
            )}
          </div>

          {loadingList ? (
            <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              Loading documents from Google Drive...
            </div>
          ) : docs.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No matching Google Docs found.
              </p>
              <button
                type="button"
                onClick={openCreateForm}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                + Create your first Google Doc
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-[560px] overflow-y-auto">
              {docs.map((item) => {
                const selected = selectedDocId === item.id;
                const modDate = item.modifiedTime
                  ? new Date(item.modifiedTime).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : '';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedDocId(item.id)}
                    className={`w-full text-left px-4 py-3 transition-colors ${
                      selected
                        ? 'bg-blue-50/70 dark:bg-blue-950/30 border-l-2 border-blue-600'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {item.name}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{item.ownerName}</span>
                      {modDate && (
                        <>
                          <span>·</span>
                          <span className="font-mono tabular-nums">Updated {modDate}</span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Reader + Append */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 space-y-4">
          {loadingDetail ? (
            <div className="py-16 text-center text-xs text-slate-500 dark:text-slate-400">
              Loading document content...
            </div>
          ) : !docDetail ? (
            <div className="py-16 text-center text-xs text-slate-500 dark:text-slate-400">
              Select a Google Doc on the left to read its contents or append updates.
            </div>
          ) : (
            <>
              <div className="pb-3 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                    {docDetail.title}
                  </h3>
                </div>
                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  <a
                    href={docDetail.webViewLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900 rounded-md"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open in Google Docs
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      onCreateTaskFromDoc(docDetail, scopedBusiness?.id || shareBizId)
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md"
                  >
                    <ListPlus className="w-3.5 h-3.5" />
                    Create Task
                  </button>
                </div>
              </div>

              {/* Document Content Preview */}
              <div className="p-4 rounded-md bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 max-h-72 overflow-y-auto whitespace-pre-wrap text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                {docDetail.bodyText || (
                  <span className="italic text-slate-400">
                    This document is currently empty.
                  </span>
                )}
              </div>

              {/* Append Update (goes through DocsConfirmModal) */}
              <form onSubmit={handleRequestAppend} className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Append Update or Note to Document
                </label>
                <textarea
                  rows={3}
                  value={appendDraft}
                  onChange={(e) => setAppendDraft(e.target.value)}
                  placeholder="Write meeting notes, status update, or deliverable summary to append..."
                  className={inputClass}
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={!appendDraft.trim()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-md"
                  >
                    Review &amp; Append to Doc
                  </button>
                </div>
              </form>

              {/* Share to Client Portal */}
              {onShareDocToClientPortal && businesses.length > 0 && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    {!scopedBusiness && (
                      <select
                        value={shareBizId}
                        onChange={(e) => setShareBizId(e.target.value)}
                        aria-label="Select client to share Google Doc with"
                        className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                      >
                        {businesses.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      disabled={sharingDoc || !shareBizId}
                      onClick={() => void handleShareDoc()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900 rounded-md disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {sharingDoc ? 'Sharing...' : 'Deliver to Client Portal'}
                    </button>
                  </div>
                  {sharedFeedback && (
                    <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      {sharedFeedback}
                    </span>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
