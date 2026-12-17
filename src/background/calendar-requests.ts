import type { CalendarClient } from '../shared/calendar-client.ts';
import type { CalendarAnswerRequest, WorkerReply } from '../shared/messages.ts';
import type { Meeting, Settings, Snapshot } from '../shared/types.ts';

export interface CalendarAnswerDependencies {
  loadSettings: () => Promise<Pick<Settings, 'jiraEmail' | 'isCalendarEnabled'>>;
  loadSnapshot: () => Promise<Snapshot | null>;
  calendarClient: CalendarClient;
  refresh: () => Promise<void>;
}

const findAnswerableMeeting = (snapshot: Snapshot | null, meetingId: string): Meeting => {
  const meeting = snapshot?.calendar?.meetings.find((candidate) => candidate.id === meetingId);
  if (!meeting) throw new Error('The meeting is no longer on the dashboard. Refresh and try again.');
  if (!meeting.canAnswer) throw new Error('This meeting cannot be answered.');
  return meeting;
};

// The reply comes after the refresh, so the card already shows what Google confirmed.
export const answerCalendarRequest = async (
  request: CalendarAnswerRequest,
  { loadSettings, loadSnapshot, calendarClient, refresh }: CalendarAnswerDependencies,
): Promise<WorkerReply<null>> => {
  try {
    const settings = await loadSettings();
    if (!settings.isCalendarEnabled) throw new Error('The calendar is turned off.');
    const meeting = findAnswerableMeeting(await loadSnapshot(), request.meetingId);
    await calendarClient.answer(settings.jiraEmail.trim(), meeting, request.answer);
    await refresh();
    return { value: null };
  } catch (error) {
    console.error('Work Radar: answering a meeting failed:', error);
    return { failure: error instanceof Error ? error.message : String(error) };
  }
};
