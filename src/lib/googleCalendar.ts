export interface GoogleCalendarEvent {
  id: string;
  summary: string;
  description: string;
  location: string;
  htmlLink: string;
  hangoutLink: string;
  startDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm or '' for all-day
  endDate: string;
  endTime: string;
  isAllDay: boolean;
  status: string;
  attendees: Array<{
    email: string;
    displayName?: string;
    responseStatus?: string;
  }>;
}

interface GoogleCalendarApiEvent {
  id: string;
  summary?: string;
  description?: string;
  location?: string;
  htmlLink?: string;
  hangoutLink?: string;
  conferenceData?: {
    entryPoints?: Array<{
      entryPointType?: string;
      uri?: string;
    }>;
  };
  status?: string;
  start?: { date?: string; dateTime?: string; timeZone?: string };
  end?: { date?: string; dateTime?: string; timeZone?: string };
  attendees?: Array<{
    email?: string;
    displayName?: string;
    responseStatus?: string;
  }>;
}

export class GoogleCalendarAuthExpiredError extends Error {
  constructor() {
    super(
      'Your Google Calendar session expired or needs Calendar permission. Please reconnect your Google account.'
    );
  }
}

async function calendarFetch(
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
    throw new GoogleCalendarAuthExpiredError();
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`Google Calendar API error (${res.status}): ${errText}`);
  }
  return res;
}

function extractMeetUrl(ev: GoogleCalendarApiEvent): string {
  if (ev.hangoutLink) return ev.hangoutLink;
  const videoEntry = ev.conferenceData?.entryPoints?.find(
    (ep) => ep.entryPointType === 'video' && ep.uri
  );
  return videoEntry?.uri ?? '';
}

export async function createGoogleMeetSpace(
  accessToken: string
): Promise<string> {
  const res = await fetch('https://meet.googleapis.com/v2/spaces', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  });
  if (!res.ok) {
    return '';
  }
  const data = (await res.json()) as { meetingUri?: string };
  return data.meetingUri ?? '';
}

function toLocalDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function toLocalTimeStr(d: Date): string {
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${h}:${min}`;
}

export async function listGoogleCalendarEvents(
  accessToken: string,
  options: { timeMinIso: string; timeMaxIso: string }
): Promise<GoogleCalendarEvent[]> {
  const params = new URLSearchParams({
    timeMin: options.timeMinIso,
    timeMax: options.timeMaxIso,
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '250',
  });

  const res = await calendarFetch(
    accessToken,
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`
  );
  const data = (await res.json()) as { items?: GoogleCalendarApiEvent[] };
  const items = data.items ?? [];

  return items
    .filter((ev) => ev.status !== 'cancelled')
    .map((ev) => {
      const isAllDay = Boolean(ev.start?.date && !ev.start?.dateTime);
      let startDate = ev.start?.date ?? '';
      let startTime = '';
      let endDate = ev.end?.date ?? startDate;
      let endTime = '';

      if (ev.start?.dateTime) {
        const s = new Date(ev.start.dateTime);
        startDate = toLocalDateStr(s);
        startTime = toLocalTimeStr(s);
      }
      if (ev.end?.dateTime) {
        const e = new Date(ev.end.dateTime);
        endDate = toLocalDateStr(e);
        endTime = toLocalTimeStr(e);
      }

      return {
        id: ev.id,
        summary: ev.summary?.trim() || '(Untitled Event)',
        description: ev.description ?? '',
        location: ev.location ?? '',
        htmlLink: ev.htmlLink ?? '',
        hangoutLink: extractMeetUrl(ev),
        startDate,
        startTime,
        endDate,
        endTime,
        isAllDay,
        status: ev.status ?? 'confirmed',
        attendees: (ev.attendees ?? [])
          .filter((a) => Boolean(a.email))
          .map((a) => ({
            email: a.email!,
            displayName: a.displayName,
            responseStatus: a.responseStatus,
          })),
      };
    });
}

export async function createGoogleCalendarEvent(
  accessToken: string,
  params: {
    summary: string;
    date: string;
    time: string;
    durationMinutes: number;
    description?: string;
    location?: string;
    attendeeEmail?: string;
    createMeetLink?: boolean;
  }
): Promise<GoogleCalendarEvent> {
  const [y, m, d] = params.date.split('-').map(Number);
  const [hh, mm] = (params.time || '09:00').split(':').map(Number);
  const start = new Date(y, (m || 1) - 1, d || 1, hh || 9, mm || 0, 0);
  const end = new Date(start.getTime() + Math.max(15, params.durationMinutes) * 60000);
  const timeZone =
    Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  const body: Record<string, unknown> = {
    summary: params.summary.trim(),
    description: params.description?.trim() || '',
    location: params.location?.trim() || '',
    start: {
      dateTime: start.toISOString(),
      timeZone,
    },
    end: {
      dateTime: end.toISOString(),
      timeZone,
    },
  };

  if (params.attendeeEmail?.trim()) {
    body.attendees = [{ email: params.attendeeEmail.trim() }];
  }

  if (params.createMeetLink) {
    body.conferenceData = {
      createRequest: {
        requestId: `deskline-${crypto.randomUUID()}`,
        conferenceSolutionKey: { type: 'hangoutsMeet' },
      },
    };
  }

  const endpoint = params.createMeetLink
    ? 'https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1'
    : 'https://www.googleapis.com/calendar/v3/calendars/primary/events';

  const res = await calendarFetch(accessToken, endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const created = (await res.json()) as GoogleCalendarApiEvent;

  let meetUrl = extractMeetUrl(created);
  if (params.createMeetLink && !meetUrl) {
    meetUrl = await createGoogleMeetSpace(accessToken);
  }

  return {
    id: created.id,
    summary: created.summary || params.summary,
    description: created.description ?? '',
    location: created.location ?? meetUrl,
    htmlLink: created.htmlLink ?? '',
    hangoutLink: meetUrl,
    startDate: params.date,
    startTime: params.time,
    endDate: toLocalDateStr(end),
    endTime: toLocalTimeStr(end),
    isAllDay: false,
    status: created.status ?? 'confirmed',
    attendees: (created.attendees ?? [])
      .filter((a) => Boolean(a.email))
      .map((a) => ({
        email: a.email!,
        displayName: a.displayName,
        responseStatus: a.responseStatus,
      })),
  };
}

export async function deleteGoogleCalendarEvent(
  accessToken: string,
  eventId: string
): Promise<void> {
  await calendarFetch(
    accessToken,
    `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(eventId)}`,
    { method: 'DELETE' }
  );
}
