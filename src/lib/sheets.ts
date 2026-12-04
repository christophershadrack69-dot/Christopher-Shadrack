export interface GoogleSheetSummary {
  id: string;
  name: string;
  modifiedTime: string;
  webViewLink: string;
  ownerName: string;
}

export interface GoogleSheetTab {
  sheetId: number;
  title: string;
  rowCount: number;
  columnCount: number;
}

export interface GoogleSheetDetail {
  spreadsheetId: string;
  title: string;
  webViewLink: string;
  sheets: GoogleSheetTab[];
  activeTabTitle: string;
  rows: string[][];
}

export class GoogleSheetsAuthExpiredError extends Error {
  constructor() {
    super(
      'Your Google Sheets session expired or needs Google Sheets & Drive permission. Please reconnect your Google account.'
    );
  }
}

async function sheetsApiFetch(
  accessToken: string,
  url: string,
  init?: RequestInit
): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.headers ?? {}),
    },
  });
  if (res.status === 401 || res.status === 403) {
    throw new GoogleSheetsAuthExpiredError();
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`Google Sheets API error (${res.status}): ${errText}`);
  }
  return res;
}

function escapeA1SheetTitle(title: string): string {
  return title.replace(/'/g, "''");
}

export async function listGoogleSheets(
  accessToken: string,
  searchQuery = ''
): Promise<GoogleSheetSummary[]> {
  const escapedQuery = searchQuery.trim().replace(/['\\]/g, '\\$&');
  const qParts = [
    "mimeType='application/vnd.google-apps.spreadsheet'",
    'trashed=false',
  ];
  if (escapedQuery) {
    qParts.push(`name contains '${escapedQuery}'`);
  }

  const params = new URLSearchParams({
    q: qParts.join(' and '),
    fields:
      'files(id,name,modifiedTime,webViewLink,owners(displayName,emailAddress))',
    orderBy: 'modifiedTime desc',
    pageSize: '30',
  });

  const res = await sheetsApiFetch(
    accessToken,
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`
  );
  const data = (await res.json()) as {
    files?: Array<{
      id: string;
      name?: string;
      modifiedTime?: string;
      webViewLink?: string;
      owners?: Array<{ displayName?: string; emailAddress?: string }>;
    }>;
  };

  return (data.files ?? []).map((f) => ({
    id: f.id,
    name: f.name || 'Untitled Spreadsheet',
    modifiedTime: f.modifiedTime || '',
    webViewLink:
      f.webViewLink || `https://docs.google.com/spreadsheets/d/${f.id}/edit`,
    ownerName:
      f.owners?.[0]?.displayName || f.owners?.[0]?.emailAddress || 'Owner',
  }));
}

export async function getGoogleSheet(
  accessToken: string,
  spreadsheetId: string,
  preferredTabTitle?: string
): Promise<GoogleSheetDetail> {
  const metaRes = await sheetsApiFetch(
    accessToken,
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=spreadsheetId,properties.title,spreadsheetUrl,sheets.properties`
  );

  const meta = (await metaRes.json()) as {
    spreadsheetId?: string;
    properties?: { title?: string };
    spreadsheetUrl?: string;
    sheets?: Array<{
      properties?: {
        sheetId?: number;
        title?: string;
        gridProperties?: { rowCount?: number; columnCount?: number };
      };
    }>;
  };

  const tabs: GoogleSheetTab[] = (meta.sheets ?? [])
    .map((s) => ({
      sheetId: s.properties?.sheetId ?? 0,
      title: s.properties?.title || 'Sheet1',
      rowCount: s.properties?.gridProperties?.rowCount ?? 0,
      columnCount: s.properties?.gridProperties?.columnCount ?? 0,
    }))
    .filter((t) => Boolean(t.title));

  const targetTab =
    (preferredTabTitle && tabs.find((t) => t.title === preferredTabTitle)) ||
    tabs[0];
  const activeTabTitle = targetTab?.title ?? '';

  let rows: string[][] = [];
  if (activeTabTitle) {
    const range = `'${escapeA1SheetTitle(activeTabTitle)}'!A1:J50`;
    const valuesRes = await sheetsApiFetch(
      accessToken,
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        spreadsheetId
      )}/values/${encodeURIComponent(range)}`
    );
    const valData = (await valuesRes.json()) as {
      values?: Array<Array<string | number | boolean>>;
    };
    rows = (valData.values ?? []).map((r) => r.map((cell) => String(cell ?? '')));
  }

  return {
    spreadsheetId: meta.spreadsheetId || spreadsheetId,
    title: meta.properties?.title || 'Untitled Spreadsheet',
    webViewLink:
      meta.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${encodeURIComponent(
        meta.spreadsheetId || spreadsheetId
      )}/edit`,
    sheets: tabs,
    activeTabTitle,
    rows,
  };
}

export async function createGoogleSheet(
  accessToken: string,
  title: string,
  tabTitle = 'Overview',
  headerColumnsCsv = ''
): Promise<{ spreadsheetId: string; title: string; webViewLink: string }> {
  const cleanTitle = title.trim() || 'Untitled Client Tracker';
  const cleanTab = tabTitle.trim() || 'Overview';

  const createRes = await sheetsApiFetch(
    accessToken,
    'https://sheets.googleapis.com/v4/spreadsheets',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        properties: { title: cleanTitle },
        sheets: [{ properties: { title: cleanTab } }],
      }),
    }
  );

  const created = (await createRes.json()) as {
    spreadsheetId: string;
    properties?: { title?: string };
    spreadsheetUrl?: string;
    sheets?: Array<{ properties?: { title?: string } }>;
  };

  const actualTabTitle =
    created.sheets?.[0]?.properties?.title || cleanTab;

  const headers = headerColumnsCsv
    .split(',')
    .map((h) => h.trim())
    .filter(Boolean);

  if (headers.length > 0) {
    const range = `'${escapeA1SheetTitle(actualTabTitle)}'!A1`;
    await sheetsApiFetch(
      accessToken,
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        created.spreadsheetId
      )}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          values: [headers],
        }),
      }
    );
  }

  return {
    spreadsheetId: created.spreadsheetId,
    title: created.properties?.title || cleanTitle,
    webViewLink:
      created.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${encodeURIComponent(
        created.spreadsheetId
      )}/edit`,
  };
}
