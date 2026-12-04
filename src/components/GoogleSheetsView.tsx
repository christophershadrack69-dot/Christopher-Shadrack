import {
  ExternalLink,
  FilePlus2,
  FileSpreadsheet,
  ListPlus,
  RefreshCw,
  Search,
  Send,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  getGoogleSheet,
  GoogleSheetsAuthExpiredError,
  listGoogleSheets,
  type GoogleSheetDetail,
  type GoogleSheetSummary,
} from '../lib/sheets';
import type { Business, MessageType } from '../types';
import { GoogleSignInButton } from './GoogleSignInButton';
import type { PendingSheetsAction } from './SheetsConfirmModal';

const SHEET_TEMPLATES = [
  {
    id: 'blank',
    label: 'Blank Sheet',
    titleSuffix: 'Tracker',
    tabTitle: 'Overview',
    headers: '',
  },
  {
    id: 'content_calendar',
    label: 'Content Calendar',
    titleSuffix: 'Social Content Calendar',
    tabTitle: 'Content Plan',
    headers: 'Publish Date, Platform, Topic, Format, Caption Draft, Status, Link',
  },
  {
    id: 'retainer_log',
    label: 'Expense & Retainer Log',
    titleSuffix: 'Expense & Hours Tracker',
    tabTitle: 'Log',
    headers: 'Date, Deliverable, Category, Hours, Amount, Currency, Status',
  },
  {
    id: 'order_tracker',
    label: 'Order & Lead Tracker',
    titleSuffix: 'Operations Tracker',
    tabTitle: 'Records',
    headers: 'Date, Reference, Contact, Request, Priority, Owner, Status',
  },
] as const;

interface GoogleSheetsViewProps {
  accessToken: string | null;
  tokenExpired?: boolean;
  businesses: Business[];
  scopedBusiness?: Business | null;
  refreshKey?: number;
  onConnectGoogle: () => Promise<void>;
  onTokenExpired: () => void;
  onRequestSheetsAction: (action: PendingSheetsAction) => void;
  onCreateTaskFromSheet: (sheet: GoogleSheetDetail, businessId?: string) => void;
  onShareSheetToClientPortal?: (payload: {
    businessId: string;
    body: string;
    messageType: MessageType;
    attachmentUrl: string;
    attachmentLabel: string;
    taskId: string;
  }) => Promise<void>;
}

export function GoogleSheetsView({
  accessToken,
  tokenExpired = false,
  businesses,
  scopedBusiness,
  refreshKey = 0,
  onConnectGoogle,
  onTokenExpired,
  onRequestSheetsAction,
  onCreateTaskFromSheet,
  onShareSheetToClientPortal,
}: GoogleSheetsViewProps) {
  const [sheets, setSheets] = useState<GoogleSheetSummary[]>([]);
  const [selectedSheetId, setSelectedSheetId] = useState<string | null>(null);
  const [selectedTabTitle, setSelectedTabTitle] = useState<string | undefined>(
    undefined
  );
  const [sheetDetail, setSheetDetail] = useState<GoogleSheetDetail | null>(null);
  const [loadingList, setLoadingList] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  const [shareBizId, setShareBizId] = useState(
    scopedBusiness?.id || businesses[0]?.id || ''
  );
  const [sharingSheet, setSharingSheet] = useState(false);
  const [sharedFeedback, setSharedFeedback] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newSheetBizId, setNewSheetBizId] = useState(
    scopedBusiness?.id || businesses[0]?.id || ''
  );
  const [newSheetTemplateId, setNewSheetTemplateId] = useState<string>('content_calendar');
  const [newSheetTitle, setNewSheetTitle] = useState('');
  const [newSheetTabTitle, setNewSheetTabTitle] = useState<string>(
    SHEET_TEMPLATES[1].tabTitle
  );
  const [newSheetHeaders, setNewSheetHeaders] = useState<string>(
    SHEET_TEMPLATES[1].headers
  );

  useEffect(() => {
    if (scopedBusiness?.id) {
      setShareBizId(scopedBusiness.id);
      setNewSheetBizId(scopedBusiness.id);
    } else if (!shareBizId && businesses[0]?.id) {
      setShareBizId(businesses[0].id);
      setNewSheetBizId(businesses[0].id);
    }
  }, [scopedBusiness?.id, businesses, shareBizId]);

  const loadSheets = useCallback(async () => {
    if (!accessToken) return;
    setLoadingList(true);
    setErrorMsg(null);
    try {
      const effectiveQuery =
        activeSearch || (scopedBusiness ? scopedBusiness.name : '');
      const list = await listGoogleSheets(accessToken, effectiveQuery);
      setSheets(list);
      if (
        list.length > 0 &&
        (!selectedSheetId || !list.some((s) => s.id === selectedSheetId))
      ) {
        setSelectedSheetId(list[0].id);
        setSelectedTabTitle(undefined);
      } else if (list.length === 0) {
        setSelectedSheetId(null);
        setSheetDetail(null);
      }
    } catch (err) {
      if (err instanceof GoogleSheetsAuthExpiredError) {
        onTokenExpired();
      }
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to load Google Sheets.'
      );
    } finally {
      setLoadingList(false);
    }
  }, [accessToken, activeSearch, scopedBusiness, selectedSheetId, onTokenExpired]);

  useEffect(() => {
    if (!accessToken) return;
    void loadSheets();
  }, [accessToken, refreshKey, loadSheets]);

  useEffect(() => {
    if (!accessToken || !selectedSheetId) {
      setSheetDetail(null);
      return;
    }
    let cancelled = false;
    setLoadingDetail(true);
    getGoogleSheet(accessToken, selectedSheetId, selectedTabTitle)
      .then((detail) => {
        if (!cancelled) {
          setSheetDetail(detail);
          setErrorMsg(null);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof GoogleSheetsAuthExpiredError) {
          onTokenExpired();
        }
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to read Google Sheet.'
        );
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });
    return () => {
      cancelled = true;
    };
  }, [accessToken, selectedSheetId, selectedTabTitle, refreshKey, onTokenExpired]);

  const handleConnect = async () => {
    setConnecting(true);
    try {
      await onConnectGoogle();
    } finally {
      setConnecting(false);
    }
  };

  const applyTemplate = (templateId: string, bizId: string) => {
    setNewSheetTemplateId(templateId);
    const tpl =
      SHEET_TEMPLATES.find((t) => t.id === templateId) ?? SHEET_TEMPLATES[0];
    const biz = businesses.find((b) => b.id === bizId);
    setNewSheetTitle(
      biz ? `${biz.name} — ${tpl.titleSuffix}` : `Client ${tpl.titleSuffix}`
    );
    setNewSheetTabTitle(tpl.tabTitle);
    setNewSheetHeaders(tpl.headers);
  };

  const openCreateForm = () => {
    const targetBizId =
      scopedBusiness?.id || newSheetBizId || businesses[0]?.id || '';
    setNewSheetBizId(targetBizId);
    applyTemplate('content_calendar', targetBizId);
    setCreateOpen(true);
  };

  const handleRequestCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSheetTitle.trim()) return;
    onRequestSheetsAction({
      actionType: 'create_sheet',
      title: newSheetTitle.trim(),
      tabTitle: newSheetTabTitle.trim() || 'Overview',
      headerColumns: newSheetHeaders.trim(),
      contextLabel: 'Create a new Google Sheet in your connected Google Drive.',
    });
    setCreateOpen(false);
  };

  const handleShareSheet = async () => {
    if (
      !sheetDetail ||
      !onShareSheetToClientPortal ||
      !shareBizId ||
      sharingSheet
    ) {
      return;
    }
    setSharingSheet(true);
    setSharedFeedback(null);
    try {
      await onShareSheetToClientPortal({
        businessId: shareBizId,
        body: `Shared Google Sheet deliverable: ${sheetDetail.title}`,
        messageType: 'deliverable',
        attachmentUrl: sheetDetail.webViewLink,
        attachmentLabel: sheetDetail.title,
        taskId: '',
      });
      const bizName =
        businesses.find((b) => b.id === shareBizId)?.name || 'client';
      setSharedFeedback(`Shared sheet link to ${bizName} portal`);
    } finally {
      setSharingSheet(false);
    }
  };

  if (!accessToken) {
    return (
      <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-8 text-center space-y-4 max-w-xl mx-auto">
        <FileSpreadsheet className="w-9 h-9 text-emerald-600 dark:text-emerald-400 mx-auto" />
        <div className="max-w-md mx-auto space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {tokenExpired
              ? 'Reconnect Google to Sync Sheets & Drive'
              : 'Connect Google Sheets & Google Drive'}
          </h2>
          {tokenExpired && (
            <div className="px-3.5 py-2.5 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-800 dark:text-amber-300">
              Your in-memory Google access token expired or cleared after a page refresh. Click Reconnect Google to access Sheets &amp; Drive.
            </div>
          )}
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Authorize Google Sheets &amp; Drive access to list, inspect, open, and create client trackers, content calendars, and reporting spreadsheets inside Deskline.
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
                  : 'Connect Google Sheets'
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
          <FileSpreadsheet className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {scopedBusiness
                ? `${scopedBusiness.name} · Google Sheets`
                : 'Google Sheets & Client Trackers'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              List spreadsheets, inspect live rows, open in Google Sheets, and create new trackers with confirmation.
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
                placeholder="Search sheets..."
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
            onClick={() => void loadSheets()}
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
            New Google Sheet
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

      {/* New Sheet Composer Card */}
      {createOpen && (
        <section className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900/70 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Create New Client Google Sheet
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
                    value={newSheetBizId}
                    disabled={Boolean(scopedBusiness)}
                    onChange={(e) => {
                      setNewSheetBizId(e.target.value);
                      applyTemplate(newSheetTemplateId, e.target.value);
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
                  {SHEET_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => applyTemplate(tpl.id, newSheetBizId)}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded border ${
                        newSheetTemplateId === tpl.id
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Spreadsheet Title *
                </label>
                <input
                  type="text"
                  required
                  maxLength={200}
                  value={newSheetTitle}
                  onChange={(e) => setNewSheetTitle(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  First Tab Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={newSheetTabTitle}
                  onChange={(e) => setNewSheetTabTitle(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Initial Header Columns (comma-separated, optional)
              </label>
              <input
                type="text"
                maxLength={500}
                value={newSheetHeaders}
                onChange={(e) => setNewSheetHeaders(e.target.value)}
                placeholder="Date, Item, Category, Status, Notes"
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
                Review &amp; Create Google Sheet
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
              Google Sheets ({sheets.length})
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
              Loading spreadsheets from Google Drive...
            </div>
          ) : sheets.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No matching Google Sheets found.
              </p>
              <button
                type="button"
                onClick={openCreateForm}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                + Create your first Google Sheet
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-[560px] overflow-y-auto">
              {sheets.map((item) => {
                const selected = selectedSheetId === item.id;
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
                    onClick={() => {
                      setSelectedSheetId(item.id);
                      setSelectedTabTitle(undefined);
                    }}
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

        {/* Right Reader */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 space-y-4">
          {loadingDetail ? (
            <div className="py-16 text-center text-xs text-slate-500 dark:text-slate-400">
              Loading spreadsheet preview...
            </div>
          ) : !sheetDetail ? (
            <div className="py-16 text-center text-xs text-slate-500 dark:text-slate-400">
              Select a Google Sheet on the left to inspect its tabs and rows or open it in Google Sheets.
            </div>
          ) : (
            <>
              <div className="pb-3 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                    {sheetDetail.title}
                  </h3>
                </div>
                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  <a
                    href={sheetDetail.webViewLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900 rounded-md"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open in Google Sheets
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      onCreateTaskFromSheet(
                        sheetDetail,
                        scopedBusiness?.id || shareBizId
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md"
                  >
                    <ListPlus className="w-3.5 h-3.5" />
                    Create Task
                  </button>
                </div>
              </div>

              {/* Tab Switcher */}
              {sheetDetail.sheets.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {sheetDetail.sheets.map((tab) => {
                    const active = tab.title === sheetDetail.activeTabTitle;
                    return (
                      <button
                        key={tab.sheetId}
                        type="button"
                        onClick={() => setSelectedTabTitle(tab.title)}
                        className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors ${
                          active
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                        }`}
                      >
                        {tab.title}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Rows Preview Table */}
              <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 max-h-80 overflow-auto">
                {sheetDetail.rows.length === 0 ? (
                  <div className="p-6 text-center text-xs italic text-slate-400">
                    This sheet tab is currently empty.
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse text-xs">
                    <tbody>
                      {sheetDetail.rows.map((row, rowIdx) => (
                        <tr
                          key={rowIdx}
                          className={
                            rowIdx === 0
                              ? 'bg-slate-100 dark:bg-slate-800 font-semibold text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-700'
                              : 'border-b border-slate-200/70 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                          }
                        >
                          {row.map((cell, colIdx) => (
                            <td
                              key={colIdx}
                              className="px-3 py-2 border-r border-slate-200/60 dark:border-slate-800 last:border-r-0 max-w-[200px] truncate"
                              title={cell}
                            >
                              {cell || '—'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {/* Share to Client Portal */}
              {onShareSheetToClientPortal && businesses.length > 0 && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    {!scopedBusiness && (
                      <select
                        value={shareBizId}
                        onChange={(e) => setShareBizId(e.target.value)}
                        aria-label="Select client to share Google Sheet with"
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
                      disabled={sharingSheet || !shareBizId}
                      onClick={() => void handleShareSheet()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900 rounded-md disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {sharingSheet ? 'Sharing...' : 'Deliver to Client Portal'}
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
