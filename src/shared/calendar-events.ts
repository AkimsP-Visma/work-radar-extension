// Reads the positional events of the Calendar web client's sync.fetcheventrange response into named fields.
// The field positions are not documented; see the google-calendar design for the verified map.

export type GuestResponseCode = 0 | 1 | 2 | 3;

export interface Guest {
  email: string;
  name: string | null;
  isRoom: boolean;
  isOrganizer: boolean;
  isSelf: boolean;
  response: GuestResponseCode;
}

interface EventBase {
  id: string;
  title: string;
  eventUrl: string;
  location: string | null;
  guests: Guest[];
  organizer: { email: string; name: string | null } | null;
  meetUrl: string | null;
  description: string;
  startMs: number;
  endMs: number;
  timeZone: string;
}

export type CalendarEvent =
  | (EventBase & { kind: 'single' })
  // An occurrence of a series edited on its own; it replaces the occurrence that started at originalStartMs.
  | (EventBase & { kind: 'changedOccurrence'; seriesId: string; originalStartMs: number; segmentId: string | null })
  | (EventBase & { kind: 'series'; recurrence: Recurrence })
  // The part of a series from a "this and following events" edit on.
  | (EventBase & { kind: 'segment'; seriesId: string; segmentStartMs: number; recurrence: Recurrence });

export interface Recurrence {
  rules: string[];
  // Occurrence starts as Google lists them; null when the response has no list.
  occurrenceStartsMs: number[] | null;
}

const FIELD = {
  id: 0,
  eventUrl: 2,
  title: 5,
  location: 7,
  rules: 12,
  seriesId: 13,
  guests: 20,
  organizer: 34,
  start: 35,
  end: 36,
  originalStart: 37,
  meetUrl: 45,
  segmentId: 55,
  absenceMarker: 61,
  recurrence: 63,
  description: 64,
} as const;

const GUEST_FIELD = { email: 0, name: 1, isRoom: 3, response: 5, isOrganizer: 8, isSelf: 9 } as const;
const WORKING_LOCATION_MARKER = 5;
const OCCURRENCE_LIST = 10;
const SEGMENT_ID_PATTERN = /^(.+)_R(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})$/;
const MS_PER_SECOND = 1000;

type Row = readonly unknown[];

const isRow = (value: unknown): value is Row => Array.isArray(value);
const textAt = (row: Row, index: number): string | null => (typeof row[index] === 'string' ? (row[index] as string) : null);

export class UnreadableCalendarError extends Error {}

// A timed moment is [null, [epoch ms], time zone]; an all-day date is [epoch ms].
const timedMoment = (value: unknown): { ms: number; timeZone: string } | null => {
  if (!isRow(value) || !isRow(value[1]) || typeof value[1][0] !== 'number') return null;
  return { ms: value[1][0], timeZone: typeof value[2] === 'string' ? value[2] : 'UTC' };
};

export const parseSegmentStart = (segmentId: string): number | null => {
  const match = SEGMENT_ID_PATTERN.exec(segmentId);
  if (!match) return null;
  const [year, month, day, hour, minute, second] = match.slice(2).map(Number);
  return Date.UTC(year, month - 1, day, hour, minute, second);
};

export const seriesIdOfSegment = (segmentId: string): string | null => SEGMENT_ID_PATTERN.exec(segmentId)?.[1] ?? null;

const isGuestResponse = (value: unknown): value is GuestResponseCode => value === 0 || value === 1 || value === 2 || value === 3;

const readGuest = (row: Row): Guest | null => {
  const email = textAt(row, GUEST_FIELD.email);
  if (!email) return null;
  const response = row[GUEST_FIELD.response];
  return {
    email,
    name: textAt(row, GUEST_FIELD.name),
    isRoom: row[GUEST_FIELD.isRoom] === true,
    isOrganizer: row[GUEST_FIELD.isOrganizer] === true,
    isSelf: row[GUEST_FIELD.isSelf] === true,
    response: isGuestResponse(response) ? response : 0,
  };
};

const readGuests = (value: unknown): Guest[] =>
  isRow(value) ? value.filter(isRow).map(readGuest).filter((guest): guest is Guest => guest !== null) : [];

const readOrganizer = (value: unknown): EventBase['organizer'] => {
  if (!isRow(value) || typeof value[0] !== 'string') return null;
  return { email: value[0], name: textAt(value, 1) };
};

// [first start in epoch seconds, [[step in seconds, count], ...]]
const readOccurrenceList = (value: unknown): number[] | null => {
  if (!isRow(value) || typeof value[0] !== 'number' || !isRow(value[1])) return null;
  let currentSeconds = value[0];
  const starts = [currentSeconds * MS_PER_SECOND];
  for (const step of value[1]) {
    if (!isRow(step) || typeof step[0] !== 'number' || typeof step[1] !== 'number') return null;
    for (let index = 0; index < step[1]; index += 1) {
      currentSeconds += step[0];
      starts.push(currentSeconds * MS_PER_SECOND);
    }
  }
  return starts;
};

const readRecurrence = (row: Row): Recurrence | null => {
  const ruleField = row[FIELD.rules];
  const rules = isRow(ruleField) ? ruleField.filter((rule): rule is string => typeof rule === 'string') : [];
  const recurrence = row[FIELD.recurrence];
  const occurrenceStartsMs = isRow(recurrence) ? readOccurrenceList(recurrence[OCCURRENCE_LIST]) : null;
  if (rules.length === 0 && occurrenceStartsMs === null) return null;
  return { rules, occurrenceStartsMs };
};

const isAbsence = (row: Row): boolean => {
  const marker = row[FIELD.absenceMarker];
  if (!isRow(marker)) return false;
  return isRow(marker[0]) || isRow(marker[WORKING_LOCATION_MARKER]);
};

const readBase = (row: Row): EventBase | null => {
  const id = textAt(row, FIELD.id);
  if (!id) throw new UnreadableCalendarError('An event has no id.');
  const start = timedMoment(row[FIELD.start]);
  const end = timedMoment(row[FIELD.end]);
  if (!start || !end) return null;
  const description = row[FIELD.description];
  return {
    id,
    title: textAt(row, FIELD.title) ?? '(No title)',
    eventUrl: textAt(row, FIELD.eventUrl) ?? '',
    location: textAt(row, FIELD.location),
    guests: readGuests(row[FIELD.guests]),
    organizer: readOrganizer(row[FIELD.organizer]),
    meetUrl: textAt(row, FIELD.meetUrl),
    description: isRow(description) ? (textAt(description, 1) ?? '') : '',
    startMs: start.ms,
    endMs: end.ms,
    timeZone: start.timeZone,
  };
};

const classify = (row: Row, base: EventBase): CalendarEvent => {
  const recurrence = readRecurrence(row);
  const seriesId = textAt(row, FIELD.seriesId);
  const segmentStartMs = parseSegmentStart(base.id);
  if (seriesId && segmentStartMs !== null) {
    return { ...base, kind: 'segment', seriesId, segmentStartMs, recurrence: recurrence ?? { rules: [], occurrenceStartsMs: null } };
  }
  if (recurrence) return { ...base, kind: 'series', recurrence };
  const originalStart = timedMoment(row[FIELD.originalStart]);
  if (seriesId && originalStart) {
    return { ...base, kind: 'changedOccurrence', seriesId, originalStartMs: originalStart.ms, segmentId: textAt(row, FIELD.segmentId) };
  }
  return { ...base, kind: 'single' };
};

// All-day, out-of-office and working-location events are not meetings, so they are dropped here.
export const readEvent = (row: unknown): CalendarEvent | null => {
  if (!isRow(row)) throw new UnreadableCalendarError('An event is not a list.');
  if (isAbsence(row)) return null;
  const base = readBase(row);
  return base ? classify(row, base) : null;
};

const RESPONSE_PREFIX = /^\)\]\}'\s*/;
const RESULT_NAME = 'fetcheventrangeaction.ferr';
const SUCCESS_CODE = 0;

export class CalendarResultError extends Error {
  readonly code: unknown;
  constructor(code: unknown) {
    super(`Google Calendar answered with error code ${String(code)}.`);
    this.code = code;
  }
}

// The response is `)]}'` and then [[name, code, [token, [[calendar address, [event, ...]], ...]]]].
export const readEventRows = (responseText: string): unknown[] => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(responseText.replace(RESPONSE_PREFIX, ''));
  } catch {
    throw new UnreadableCalendarError('The answer is not JSON.');
  }
  const result = isRow(parsed) && isRow(parsed[0]) ? parsed[0] : null;
  if (!result || result[0] !== RESULT_NAME) throw new UnreadableCalendarError('The answer has an unknown shape.');
  if (result[1] !== SUCCESS_CODE) throw new CalendarResultError(result[1]);
  const calendars = isRow(result[2]) ? result[2][1] : null;
  if (!isRow(calendars)) throw new UnreadableCalendarError('The answer has no calendar list.');
  return calendars.filter(isRow).flatMap((calendar) => (isRow(calendar[1]) ? calendar[1] : []));
};
