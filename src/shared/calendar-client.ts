import { CalendarResultError } from './calendar-events.ts';
import { NOT_SIGNED_IN_FAILURE } from './calendar-failures.ts';
import { readMeetingsOfDay } from './calendar-meetings.ts';
import type { TimeRange } from './calendar-recurrence.ts';
import {
  answerOperation,
  eventRangeRequest,
  isSyncAccepted,
  readClientConfig,
  syncRequest,
  type CalendarClientConfig,
  type MeetingAnswer,
} from './calendar-requests.ts';
import type { Meeting } from './types.ts';

const CALENDAR_HOST = 'calendar.google.com';
const CALENDAR_BASE_URL = `https://${CALENDAR_HOST}/calendar/u/0`;
const PAGE_URL = `${CALENDAR_BASE_URL}/r`;
const EVENT_RANGE_URL = `${CALENDAR_BASE_URL}/sync.fetcheventrange`;
const SYNC_URL = `${CALENDAR_BASE_URL}/sync.sync`;
const FORM_CONTENT_TYPE = 'application/x-www-form-urlencoded;charset=UTF-8';
// The request the Calendar page itself sends to write carries these headers.
const WRITE_HEADERS = { 'X-If-No-Redirect': '1', 'X-Is-Xhr-Request': '1' };

// Only requests to Google Calendar carry the browser's cookies: they are its sign-in.
const WITH_SESSION_COOKIE = { credentials: 'include' } as const;

export class SignedOutError extends Error {
  constructor() {
    super(NOT_SIGNED_IN_FAILURE);
  }
}

export interface CalendarConfigStore {
  load(): Promise<CalendarClientConfig | null>;
  save(config: CalendarClientConfig): Promise<void>;
}

export interface CalendarClient {
  fetchMeetings(email: string, day: TimeRange): Promise<Meeting[]>;
  answer(email: string, meeting: Meeting, answer: MeetingAnswer): Promise<void>;
}

// Google sends a request without a session to its sign-in page.
const assertSignedIn = (response: Response): void => {
  if (new URL(response.url).host !== CALENDAR_HOST) throw new SignedOutError();
};

export const createCalendarClient = ({
  configStore,
  fetchFn = fetch,
  now = Date.now,
}: {
  configStore: CalendarConfigStore;
  fetchFn?: typeof fetch;
  now?: () => number;
}): CalendarClient => {
  const readPageConfig = async (): Promise<CalendarClientConfig> => {
    const response = await fetchFn(PAGE_URL, { method: 'GET', ...WITH_SESSION_COOKIE });
    assertSignedIn(response);
    if (!response.ok) throw new Error(`The Calendar page answered ${response.status}.`);
    const config = readClientConfig(await response.text(), now());
    if (!config) throw new Error('The Calendar page has no client configuration.');
    await configStore.save(config);
    return config;
  };

  const post = (url: string, fields: Record<string, string>, headers: Record<string, string> = {}) =>
    fetchFn(url, {
      method: 'POST',
      ...WITH_SESSION_COOKIE,
      headers: { 'Content-Type': FORM_CONTENT_TYPE, ...headers },
      body: new URLSearchParams({ cwuik: '10', hl: 'en', ...fields }).toString(),
    });

  // Without the write headers, so a missing sign-in shows as Google's redirect to its sign-in page.
  const requestMeetings = async (email: string, day: TimeRange, config: CalendarClientConfig): Promise<Meeting[]> => {
    const response = await post(EVENT_RANGE_URL, { 'f.req': JSON.stringify(eventRangeRequest(email, day, config)) });
    assertSignedIn(response);
    if (!response.ok) throw new Error(`Google Calendar answered ${response.status}.`);
    return readMeetingsOfDay(await response.text(), day);
  };

  // Google refuses an outdated client build with an error code, so the page is read again once.
  const fetchMeetings = async (email: string, day: TimeRange): Promise<Meeting[]> => {
    const storedConfig = await configStore.load();
    if (!storedConfig) return requestMeetings(email, day, await readPageConfig());
    try {
      return await requestMeetings(email, day, storedConfig);
    } catch (error) {
      if (!(error instanceof CalendarResultError)) throw error;
      return requestMeetings(email, day, await readPageConfig());
    }
  };

  const sendAnswer = async (email: string, meeting: Meeting, answer: MeetingAnswer, config: CalendarClientConfig) => {
    if (!config.secid) throw new Error('The Calendar page has no anti-forgery token, so the answer was not sent.');
    const fReq = JSON.stringify(syncRequest(answerOperation(email, meeting, answer), config));
    return post(SYNC_URL, { 'f.req': fReq, secid: config.secid }, WRITE_HEADERS);
  };

  // Setting a response is idempotent, so one retry with a fresh secid cannot answer twice.
  const answer = async (email: string, meeting: Meeting, meetingAnswer: MeetingAnswer): Promise<void> => {
    const storedConfig = await configStore.load();
    const usableConfig = storedConfig?.secid ? storedConfig : null;
    let response = await sendAnswer(email, meeting, meetingAnswer, usableConfig ?? (await readPageConfig()));
    if (usableConfig && !response.ok) response = await sendAnswer(email, meeting, meetingAnswer, await readPageConfig());
    assertSignedIn(response);
    if (!response.ok) throw new Error(`Google Calendar refused the answer (${response.status}).`);
    if (!isSyncAccepted(await response.text())) throw new Error('Google Calendar did not confirm the answer.');
  };

  return { fetchMeetings, answer };
};
