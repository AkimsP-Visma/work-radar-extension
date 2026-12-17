import { readEvent, readEventRows, type CalendarEvent, type Guest, type GuestResponseCode } from './calendar-events.ts';
import { overlaps, recurringOccurrences, type Occurrence, type TimeRange } from './calendar-recurrence.ts';
import type { Meeting, MeetingResponse } from './types.ts';

type EventFields = Omit<CalendarEvent, 'kind'>;

const RESPONSES: Record<GuestResponseCode, MeetingResponse> = {
  0: 'notAnswered',
  1: 'declined',
  2: 'tentative',
  3: 'accepted',
};

// Occurrence ids carry the original start as yyyymmddThhmmssZ.
const occurrenceStamp = (startMs: number): string =>
  new Date(startMs).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

const answerState = (guests: Guest[]): Pick<Meeting, 'response' | 'canAnswer'> => {
  const self = guests.find((guest) => guest.isSelf);
  if (!self || self.isOrganizer) return { response: 'accepted', canAnswer: false };
  return { response: RESPONSES[self.response], canAnswer: true };
};

const roomOf = (event: EventFields): string | null =>
  event.location ?? event.guests.find((guest) => guest.isRoom)?.name ?? null;

// Google often leaves the organizer's name out; the guest list may still have it.
const organizerOf = (event: EventFields): Meeting['organizer'] => {
  if (!event.organizer) return null;
  const { email, name } = event.organizer;
  return { email, name: name ?? event.guests.find((guest) => guest.email === email)?.name ?? null };
};

const toMeeting = (event: EventFields, id: string, startMs: number, endMs: number): Meeting => ({
  id,
  title: event.title,
  start: new Date(startMs).toISOString(),
  end: new Date(endMs).toISOString(),
  timeZone: event.timeZone,
  room: roomOf(event),
  meetUrl: event.meetUrl,
  organizer: organizerOf(event),
  description: event.description,
  ...answerState(event.guests),
  eventUrl: event.eventUrl,
});

const occurrenceMeeting = ({ event, seriesId, startMs, endMs }: Occurrence): Meeting =>
  toMeeting(event, `${seriesId}_${occurrenceStamp(startMs)}`, startMs, endMs);

const isSingleTime = (event: CalendarEvent): boolean => event.kind === 'single' || event.kind === 'changedOccurrence';

const byStartThenTitle = (left: Meeting, right: Meeting): number =>
  left.start.localeCompare(right.start) || left.title.localeCompare(right.title);

export const meetingsOfDay = (events: CalendarEvent[], day: TimeRange): Meeting[] => {
  const singles = events
    .filter(isSingleTime)
    .filter((event) => overlaps({ startMs: event.startMs, endMs: event.endMs }, day))
    .map((event) => toMeeting(event, event.id, event.startMs, event.endMs));
  const occurrences = recurringOccurrences(events, day).map(occurrenceMeeting);
  return [...singles, ...occurrences].sort(byStartThenTitle);
};

export const readMeetingsOfDay = (responseText: string, day: TimeRange): Meeting[] => {
  const events = readEventRows(responseText)
    .map(readEvent)
    .filter((event): event is CalendarEvent => event !== null);
  return meetingsOfDay(events, day);
};
