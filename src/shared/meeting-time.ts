import type { Meeting } from './types.ts';

export type MeetingTimeState = 'ended' | 'running' | 'soon' | 'coming';

type MeetingTimes = Pick<Meeting, 'start' | 'end'>;

const MS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
const SOON_MINUTES = 5;

const clockFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const dateFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

const minutesUntil = (iso: string, nowMs: number): number => Math.ceil((Date.parse(iso) - nowMs) / MS_PER_MINUTE);

export const meetingTimeState = (meeting: MeetingTimes, nowMs: number): MeetingTimeState => {
  if (Date.parse(meeting.end) <= nowMs) return 'ended';
  if (Date.parse(meeting.start) <= nowMs) return 'running';
  return minutesUntil(meeting.start, nowMs) <= SOON_MINUTES ? 'soon' : 'coming';
};

const formatMinutes = (minutes: number): string => {
  if (minutes < MINUTES_PER_HOUR) return `${minutes}m`;
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
};

export const meetingNote = (meeting: MeetingTimes, nowMs: number): string => {
  const state = meetingTimeState(meeting, nowMs);
  if (state === 'ended') return '';
  if (state === 'running') return `ends in ${formatMinutes(minutesUntil(meeting.end, nowMs))}`;
  return `in ${formatMinutes(minutesUntil(meeting.start, nowMs))}`;
};

export const formatMeetingLength = (meeting: MeetingTimes): string =>
  formatMinutes(Math.round((Date.parse(meeting.end) - Date.parse(meeting.start)) / MS_PER_MINUTE));

// In the computer's time zone, like the rest of the dashboard.
export const formatTimeRange = (meeting: MeetingTimes): string =>
  `${clockFormat.format(new Date(meeting.start))}-${clockFormat.format(new Date(meeting.end))}`;

export const formatMeetingDate = (meeting: MeetingTimes): string => dateFormat.format(new Date(meeting.start));

// -1 when every meeting has ended.
export const firstUnfinishedIndex = (meetings: MeetingTimes[], nowMs: number): number =>
  meetings.findIndex((meeting) => Date.parse(meeting.end) > nowMs);
