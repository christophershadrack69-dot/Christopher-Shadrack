export interface GmailMessageSummary {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  to: string;
  date: string;
  snippet: string;
  bodyText: string;
  labelIds: string[];
  unread: boolean;
}

export interface GmailProfileInfo {
  emailAddress: string;
  messagesTotal: number;
  threadsTotal: number;
}

interface GmailApiHeader {
  name?: string;
  value?: string;
}

interface GmailApiPart {
  mimeType?: string;
  body?: { data?: string };
  parts?: GmailApiPart[];
}

interface GmailApiMessage {
  id: string;
  threadId: string;
  snippet?: string;
  labelIds?: string[];
  payload?: {
    mimeType?: string;
    headers?: GmailApiHeader[];
    body?: { data?: string };
    parts?: GmailApiPart[];
  };
}

function decodeBase64Url(input: string): string {
  try {
    const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + '='.repeat(padLength);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  } catch {
    return '';
  }
}

function encodeBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function stripHtmlTags(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractBodyText(payload?: GmailApiMessage['payload']): string {
  if (!payload) return '';

  const findPart = (parts?: GmailApiPart[], targetMime = 'text/plain'): string | null => {
    if (!parts) return null;
    for (const part of parts) {
      if (part.mimeType === targetMime && part.body?.data) {
        return decodeBase64Url(part.body.data);
      }
      if (part.parts) {
        const nested = findPart(part.parts, targetMime);
        if (nested) return nested;
      }
    }
    return null;
  };

  if (payload.mimeType === 'text/plain' && payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  const plain = findPart(payload.parts, 'text/plain');
  if (plain) return plain;

  if (payload.mimeType === 'text/html' && payload.body?.data) {
    return stripHtmlTags(decodeBase64Url(payload.body.data));
  }
  const html = findPart(payload.parts, 'text/html');
  if (html) return stripHtmlTags(html);

  if (payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  return '';
}

function getHeader(headers: GmailApiHeader[] | undefined, name: string): string {
  if (!headers) return '';
  const match = headers.find((h) => h.name?.toLowerCase() === name.toLowerCase());
  return match?.value ?? '';
}

export class GmailAuthExpiredError extends Error {
  constructor() {
    super('Your Gmail session expired. Please reconnect your Google account.');
  }
}

async function gmailFetch(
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
    throw new GmailAuthExpiredError();
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`Gmail API error (${res.status}): ${errText}`);
  }
  return res;
}

export async function fetchGmailProfile(
  accessToken: string
): Promise<GmailProfileInfo> {
  const res = await gmailFetch(
    accessToken,
    'https://gmail.googleapis.com/gmail/v1/users/me/profile'
  );
  return (await res.json()) as GmailProfileInfo;
}

export async function listGmailMessages(
  accessToken: string,
  options?: { q?: string; maxResults?: number }
): Promise<GmailMessageSummary[]> {
  const params = new URLSearchParams();
  params.set('maxResults', String(options?.maxResults ?? 15));
  if (options?.q?.trim()) {
    params.set('q', options.q.trim());
  }

  const listRes = await gmailFetch(
    accessToken,
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?${params.toString()}`
  );
  const listData = (await listRes.json()) as {
    messages?: { id: string; threadId: string }[];
  };

  const refs = listData.messages ?? [];
  if (refs.length === 0) return [];

  const details = await Promise.all(
    refs.map(async (ref) => {
      const msgRes = await gmailFetch(
        accessToken,
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(ref.id)}?format=full`
      );
      return (await msgRes.json()) as GmailApiMessage;
    })
  );

  return details.map((msg) => {
    const headers = msg.payload?.headers;
    const labelIds = msg.labelIds ?? [];
    const bodyText = extractBodyText(msg.payload) || msg.snippet || '';
    return {
      id: msg.id,
      threadId: msg.threadId,
      subject: getHeader(headers, 'Subject') || '(No Subject)',
      from: getHeader(headers, 'From') || 'Unknown sender',
      to: getHeader(headers, 'To') || '',
      date: getHeader(headers, 'Date') || '',
      snippet: msg.snippet ?? '',
      bodyText,
      labelIds,
      unread: labelIds.includes('UNREAD'),
    };
  });
}

function buildMimeMessage(params: {
  to: string;
  subject: string;
  body: string;
}): string {
  const cleanTo = params.to.replace(/[\r\n]/g, '').trim();
  const cleanSubject = params.subject.replace(/[\r\n]/g, '').trim();
  const lines = [
    `To: ${cleanTo}`,
    `Subject: ${cleanSubject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    params.body,
  ];
  return encodeBase64Url(lines.join('\r\n'));
}

export async function sendGmailMessage(
  accessToken: string,
  params: { to: string; subject: string; body: string; threadId?: string }
): Promise<{ id: string; threadId: string }> {
  const raw = buildMimeMessage(params);
  const payload: { raw: string; threadId?: string } = { raw };
  if (params.threadId) {
    payload.threadId = params.threadId;
  }

  const res = await gmailFetch(
    accessToken,
    'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }
  );
  return (await res.json()) as { id: string; threadId: string };
}

export async function createGmailDraft(
  accessToken: string,
  params: { to: string; subject: string; body: string; threadId?: string }
): Promise<{ id: string }> {
  const raw = buildMimeMessage(params);
  const message: { raw: string; threadId?: string } = { raw };
  if (params.threadId) {
    message.threadId = params.threadId;
  }

  const res = await gmailFetch(
    accessToken,
    'https://gmail.googleapis.com/gmail/v1/users/me/drafts',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
    }
  );
  return (await res.json()) as { id: string };
}

export async function trashGmailMessage(
  accessToken: string,
  messageId: string
): Promise<void> {
  await gmailFetch(
    accessToken,
    `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(messageId)}/trash`,
    { method: 'POST' }
  );
}
