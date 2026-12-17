import { SignedOutError, type CalendarClient } from './calendar-client.ts';
import type { TimeRange } from './calendar-recurrence.ts';
import { NO_EMAIL_FAILURE, NOT_SIGNED_IN_FAILURE, UNREADABLE_FAILURE } from './calendar-failures.ts';
import type { CalendarState, Settings } from './types.ts';

export const localDay = (now: Date): TimeRange => ({
  startMs: new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime(),
  endMs: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime(),
});

const failureMessage = (error: unknown): string => {
  if (error instanceof SignedOutError) return NOT_SIGNED_IN_FAILURE;
  return `${UNREADABLE_FAILURE} ${error instanceof Error ? error.message : String(error)}`;
};

// Undefined while the calendar is turned off; a failure never throws, so it cannot cost GitHub or Jira anything.
export const loadCalendar = async (
  settings: Pick<Settings, 'isCalendarEnabled' | 'jiraEmail'>,
  calendarClient: CalendarClient | null,
  now: Date,
): Promise<CalendarState | undefined> => {
  if (!settings.isCalendarEnabled || !calendarClient) return undefined;
  const email = settings.jiraEmail.trim();
  if (email === '') return { meetings: [], failure: NO_EMAIL_FAILURE };
  try {
    return { meetings: await calendarClient.fetchMeetings(email, localDay(now)), failure: null };
  } catch (error) {
    console.error('Work Radar: reading Google Calendar failed:', error);
    return { meetings: [], failure: failureMessage(error) };
  }
};
