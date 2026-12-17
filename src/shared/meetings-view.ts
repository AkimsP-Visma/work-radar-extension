import type { CalendarState } from './types.ts';

export type MeetingsView = { kind: 'hidden' } | { kind: 'loading' } | { kind: 'ready'; calendar: CalendarState };

// The setting decides, not the snapshot: a snapshot stored before the calendar was turned on has no meetings yet.
// Null means the setting is not loaded yet, which shows nothing rather than a loading text that may be wrong.
export const meetingsView = (isCalendarEnabled: boolean | null, calendar: CalendarState | undefined): MeetingsView => {
  if (!isCalendarEnabled) return { kind: 'hidden' };
  return calendar ? { kind: 'ready', calendar } : { kind: 'loading' };
};
