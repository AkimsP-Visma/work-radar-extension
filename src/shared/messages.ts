import type { MeetingAnswer } from './calendar-requests.ts';
import type { JiraTransition } from './jira-client.ts';
import type { TokenName } from './types.ts';

export const REFRESH_MESSAGE = 'work-radar:refresh';
export const JIRA_TRANSITIONS_MESSAGE = 'work-radar:jira-transitions';
export const JIRA_MOVE_MESSAGE = 'work-radar:jira-move';
export const TEST_CREDENTIALS_MESSAGE = 'work-radar:test-credentials';
export const CALENDAR_ANSWER_MESSAGE = 'work-radar:calendar-answer';

export type JiraRequest =
  | { type: typeof JIRA_TRANSITIONS_MESSAGE; issueKey: string }
  | { type: typeof JIRA_MOVE_MESSAGE; issueKey: string; transitionId: string };

// What is typed in the settings page; blank fields fall back to what is saved.
export interface CredentialTestRequest {
  type: typeof TEST_CREDENTIALS_MESSAGE;
  source: TokenName;
  token: string;
  email: string;
}

// The worker looks the meeting up in the stored snapshot, so a page cannot make it write anything else.
export interface CalendarAnswerRequest {
  type: typeof CALENDAR_ANSWER_MESSAGE;
  meetingId: string;
  answer: MeetingAnswer;
}

export type WorkerRequest = JiraRequest | CredentialTestRequest | CalendarAnswerRequest;

export type WorkerReply<Value> = { value: Value } | { failure: string };

export const isJiraRequest = (message: unknown): message is JiraRequest => {
  if (typeof message !== 'object' || message === null) return false;
  const { type, issueKey } = message as Record<string, unknown>;
  return (type === JIRA_TRANSITIONS_MESSAGE || type === JIRA_MOVE_MESSAGE) && typeof issueKey === 'string';
};

export const isCredentialTestRequest = (message: unknown): message is CredentialTestRequest => {
  if (typeof message !== 'object' || message === null) return false;
  const { type, source, token, email } = message as Record<string, unknown>;
  return (
    type === TEST_CREDENTIALS_MESSAGE &&
    (source === 'github' || source === 'jira') &&
    typeof token === 'string' &&
    typeof email === 'string'
  );
};

const MEETING_ANSWERS: readonly unknown[] = ['accepted', 'tentative', 'declined'] satisfies MeetingAnswer[];

export const isCalendarAnswerRequest = (message: unknown): message is CalendarAnswerRequest => {
  if (typeof message !== 'object' || message === null) return false;
  const { type, meetingId, answer } = message as Record<string, unknown>;
  return type === CALENDAR_ANSWER_MESSAGE && typeof meetingId === 'string' && MEETING_ANSWERS.includes(answer);
};

export const requestRefresh = (): Promise<unknown> => chrome.runtime.sendMessage(REFRESH_MESSAGE);

// The service worker holds the credentials, so pages ask it to make every call that needs them.
const sendWorkerRequest = async <Value>(request: WorkerRequest): Promise<Value> => {
  const reply: WorkerReply<Value> | undefined = await chrome.runtime.sendMessage(request);
  if (!reply) throw new Error('Work Radar did not answer.');
  if ('failure' in reply) throw new Error(reply.failure);
  return reply.value;
};

export const requestJiraTransitions = (issueKey: string): Promise<JiraTransition[]> =>
  sendWorkerRequest({ type: JIRA_TRANSITIONS_MESSAGE, issueKey });

export const requestJiraMove = (issueKey: string, transitionId: string): Promise<void> =>
  sendWorkerRequest({ type: JIRA_MOVE_MESSAGE, issueKey, transitionId });

export const requestCredentialTest = (source: TokenName, token: string, email: string): Promise<string> =>
  sendWorkerRequest({ type: TEST_CREDENTIALS_MESSAGE, source, token, email });

export const requestCalendarAnswer = (meetingId: string, answer: MeetingAnswer): Promise<void> =>
  sendWorkerRequest({ type: CALENDAR_ANSWER_MESSAGE, meetingId, answer });
