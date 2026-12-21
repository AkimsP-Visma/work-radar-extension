// Builds the f.req bodies of the Calendar web client's internal requests, as captured from the Calendar page.
import type { TimeRange } from './calendar-recurrence.ts';
import type { Meeting, MeetingResponse } from './types.ts';

export interface CalendarClientConfig {
  build: string;
  server: string;
  // The page's anti-forgery token, needed only for writes. Null when the page does not hold it where expected.
  secid: string | null;
}

export type MeetingAnswer = Exclude<MeetingResponse, 'notAnswered'>;

const CLIENT_ID = 1043587353;
const TIME_ZONE_DATA_VERSION = '2026f';
const DAY_MS = 86_400_000;
const EMPTY_EVENT_FIELDS = 41;
const UPDATE_EVENT = 12;
const OPERATION_FLAGS = 16;
const SYNC_TIMEOUT_MS = 20000;
const SYNC_REQUEST_KIND = [5, 16, null, [1]];
const RESPONSE_PREFIX = /^\)\]\}'\s*/;
const SYNC_RESULT_NAME = 'syncaction.sr';
const SYNC_SUCCESS_CODE = 0;

const RESPONSE_CODES: Record<MeetingResponse, number> = { notAnswered: 0, declined: 1, tentative: 2, accepted: 3 };

// Each value is found on its own, so a change in the page around one of them cannot hide the others.
const BUILD_PATTERN = /calendar\.web_\d{8}\.\d+_p\d+/;
const SERVER_PATTERN = /prod-\d+-[a-z]+\.web/;
// secid is a token, optionally followed by a colon and the time the page was made in milliseconds.
const SECID_BEFORE_SERVER_PATTERN = /"([A-Za-z0-9_-]{20,}(?::\d+)?)",null,"prod-\d+-[a-z]+\.web"/;
const TIMED_TOKEN_PATTERN = /"([A-Za-z0-9_-]{20,}:(\d{13}))"/g;
const PAGE_TIME_TOLERANCE_MS = 86_400_000;

// When the page moves secid, its own format still finds it: the only token whose time is close to now.
const findTimedSecid = (pageHtml: string, nowMs: number): string | null => {
  const candidates = [...pageHtml.matchAll(TIMED_TOKEN_PATTERN)]
    .filter((match) => Math.abs(Number(match[2]) - nowMs) <= PAGE_TIME_TOLERANCE_MS)
    .map((match) => match[1]);
  const distinct = [...new Set(candidates)];
  return distinct.length === 1 ? distinct[0] : null;
};

export const readClientConfig = (pageHtml: string, nowMs: number): CalendarClientConfig | null => {
  const build = BUILD_PATTERN.exec(pageHtml)?.[0];
  const server = SERVER_PATTERN.exec(pageHtml)?.[0];
  if (!build || !server) return null;
  const secid = SECID_BEFORE_SERVER_PATTERN.exec(pageHtml)?.[1] ?? findTimedSecid(pageHtml, nowMs);
  return { build, server, secid };
};

const clientDescriptor = ({ build, server }: CalendarClientConfig): unknown[] => [
  null, 3, build, null, null, null, null, CLIENT_ID, null, 'WEB', server, 1, null, null, null, 0,
  null, TIME_ZONE_DATA_VERSION, 1, 1, null, 1, 1, null, 1, 1, 1,
];
const OPTIONS = [null, 1, 1, 1, 1, null, 0, 1];

// The range is in whole days since 1970-01-01 UTC and seems inclusive. Local noon names the local date in any zone;
// one extra day on each side keeps a meeting across midnight, and the meetings are cut to the local day later.
export const eventRangeRequest = (email: string, day: TimeRange, config: CalendarClientConfig): unknown[] => {
  const localDayNumber = Math.floor((day.startMs + day.endMs) / 2 / DAY_MS);
  return [[[email], [null, null, localDayNumber - 1, localDayNumber + 1], clientDescriptor(config), OPTIONS]];
};

const responseEntry = (response: MeetingResponse): unknown[] => [RESPONSE_CODES[response], null, '', null, 0];

const moment = (iso: string, timeZone: string): unknown[] => [null, [Date.parse(iso)], timeZone];

export const answerOperation = (email: string, meeting: Meeting, answer: MeetingAnswer): unknown[] => {
  const change = [
    responseEntry(meeting.response),
    [moment(meeting.start, meeting.timeZone), moment(meeting.end, meeting.timeZone), 0],
    responseEntry(answer),
  ];
  const patch = [...Array(EMPTY_EVENT_FIELDS).fill(null), change];
  // The exact nesting of the operation the Calendar page sends; one level off and Google refuses it with 400.
  return [UPDATE_EVENT, null, [[null, [meeting.id, null, null, [patch], 0]], email], null, null, OPERATION_FLAGS];
};

export const syncRequest = (operation: unknown[], config: CalendarClientConfig): unknown[] => [
  [clientDescriptor(config), null, null, null, [operation], null, null, [], null, [SYNC_REQUEST_KIND], null, null, null, OPTIONS],
  SYNC_TIMEOUT_MS,
];

// A confirmed write answers [["syncaction.sr", 0, ...]].
export const isSyncAccepted = (responseText: string): boolean => {
  try {
    const parsed: unknown = JSON.parse(responseText.replace(RESPONSE_PREFIX, ''));
    const result = Array.isArray(parsed) && Array.isArray(parsed[0]) ? parsed[0] : null;
    return result !== null && result[0] === SYNC_RESULT_NAME && result[1] === SYNC_SUCCESS_CODE;
  } catch {
    return false;
  }
};
