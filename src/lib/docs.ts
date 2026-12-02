export interface GoogleDocSummary {
  id: string;
  name: string;
  modifiedTime: string;
  webViewLink: string;
  ownerName: string;
}

export interface GoogleDocDetail {
  documentId: string;
  title: string;
  webViewLink: string;
  bodyText: string;
  endIndex: number;
}

export class GoogleDocsAuthExpiredError extends Error {
  constructor() {
    super(
      'Your Google Docs session expired or needs Google Docs permission. Please reconnect your Google account.'
    );
  }
}

async function docsApiFetch(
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
    throw new GoogleDocsAuthExpiredError();
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`Google Docs API error (${res.status}): ${errText}`);
  }
  return res;
}

interface DocsParagraphElement {
  textRun?: { content?: string };
}

interface DocsStructuralElement {
  endIndex?: number;
  paragraph?: { elements?: DocsParagraphElement[] };
  table?: {
    tableRows?: Array<{
      tableCells?: Array<{
        content?: DocsStructuralElement[];
      }>;
    }>;
  };
  tableOfContents?: {
    content?: DocsStructuralElement[];
  };
}

function extractTextFromElements(elements: DocsStructuralElement[]): string {
  const chunks: string[] = [];
  for (const el of elements) {
    if (el.paragraph?.elements) {
      for (const pEl of el.paragraph.elements) {
        if (pEl.textRun?.content) {
          chunks.push(pEl.textRun.content);
        }
      }
    }
    if (el.table?.tableRows) {
      for (const row of el.table.tableRows) {
        const cellTexts: string[] = [];
        for (const cell of row.tableCells ?? []) {
          if (cell.content) {
            cellTexts.push(extractTextFromElements(cell.content).trim());
          }
        }
        if (cellTexts.some(Boolean)) {
          chunks.push(`${cellTexts.join(' | ')}\n`);
        }
      }
    }
    if (el.tableOfContents?.content) {
      chunks.push(extractTextFromElements(el.tableOfContents.content));
    }
  }
  return chunks.join('');
}

export async function listGoogleDocs(
  accessToken: string,
  searchQuery = ''
): Promise<GoogleDocSummary[]> {
  const escapedQuery = searchQuery.trim().replace(/['\\]/g, '\\$&');
  const qParts = [
    "mimeType='application/vnd.google-apps.document'",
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

  const res = await docsApiFetch(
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
    name: f.name || 'Untitled Document',
    modifiedTime: f.modifiedTime || '',
    webViewLink:
      f.webViewLink || `https://docs.google.com/document/d/${f.id}/edit`,
    ownerName:
      f.owners?.[0]?.displayName || f.owners?.[0]?.emailAddress || 'Owner',
  }));
}

export async function getGoogleDoc(
  accessToken: string,
  documentId: string
): Promise<GoogleDocDetail> {
  const res = await docsApiFetch(
    accessToken,
    `https://docs.googleapis.com/v1/documents/${encodeURIComponent(documentId)}`
  );
  const data = (await res.json()) as {
    documentId: string;
    title?: string;
    body?: { content?: DocsStructuralElement[] };
  };

  const elements = data.body?.content ?? [];
  const bodyText = extractTextFromElements(elements).replace(/\n+$/, '');
  const lastEnd = elements.reduce(
    (max, el) => (el.endIndex && el.endIndex > max ? el.endIndex : max),
    1
  );

  return {
    documentId: data.documentId || documentId,
    title: data.title || 'Untitled Document',
    webViewLink: `https://docs.google.com/document/d/${encodeURIComponent(
      data.documentId || documentId
    )}/edit`,
    bodyText,
    endIndex: Math.max(1, lastEnd - 1),
  };
}

export async function createGoogleDoc(
  accessToken: string,
  title: string,
  initialContent = ''
): Promise<{ documentId: string; title: string; webViewLink: string }> {
  const createRes = await docsApiFetch(
    accessToken,
    'https://docs.googleapis.com/v1/documents',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: title.trim() || 'Untitled Client Doc' }),
    }
  );
  const created = (await createRes.json()) as {
    documentId: string;
    title?: string;
  };

  const trimmedContent = initialContent.trim();
  if (trimmedContent) {
    await docsApiFetch(
      accessToken,
      `https://docs.googleapis.com/v1/documents/${encodeURIComponent(
        created.documentId
      )}:batchUpdate`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requests: [
            {
              insertText: {
                location: { index: 1 },
                text: `${trimmedContent}\n`,
              },
            },
          ],
        }),
      }
    );
  }

  return {
    documentId: created.documentId,
    title: created.title || title.trim(),
    webViewLink: `https://docs.google.com/document/d/${encodeURIComponent(
      created.documentId
    )}/edit`,
  };
}

export async function appendGoogleDocText(
  accessToken: string,
  documentId: string,
  textToAppend: string
): Promise<GoogleDocDetail> {
  const latest = await getGoogleDoc(accessToken, documentId);
  const cleanText = textToAppend.trim();
  if (!cleanText) return latest;

  const prefix = latest.bodyText.length > 0 ? '\n\n' : '';
  await docsApiFetch(
    accessToken,
    `https://docs.googleapis.com/v1/documents/${encodeURIComponent(
      documentId
    )}:batchUpdate`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requests: [
          {
            insertText: {
              location: { index: latest.endIndex },
              text: `${prefix}${cleanText}`,
            },
          },
        ],
      }),
    }
  );

  return getGoogleDoc(accessToken, documentId);
}
