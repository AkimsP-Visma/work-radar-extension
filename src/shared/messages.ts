import type { JiraTransition } from './jira-client.ts';

export const REFRESH_MESSAGE = 'work-radar:refresh';
export const JIRA_TRANSITIONS_MESSAGE = 'work-radar:jira-transitions';
export const JIRA_MOVE_MESSAGE = 'work-radar:jira-move';

export type JiraRequest =
  | { type: typeof JIRA_TRANSITIONS_MESSAGE; issueKey: string }
  | { type: typeof JIRA_MOVE_MESSAGE; issueKey: string; transitionId: string };

export type JiraReply<Value> = { value: Value } | { failure: string };

export const isJiraRequest = (message: unknown): message is JiraRequest => {
  if (typeof message !== 'object' || message === null) return false;
  const { type, issueKey } = message as Record<string, unknown>;
  return (type === JIRA_TRANSITIONS_MESSAGE || type === JIRA_MOVE_MESSAGE) && typeof issueKey === 'string';
};

export const requestRefresh = (): Promise<unknown> => chrome.runtime.sendMessage(REFRESH_MESSAGE);

// The service worker holds the Jira credentials, so pages ask it to make the call.
const sendJiraRequest = async <Value>(request: JiraRequest): Promise<Value> => {
  const reply: JiraReply<Value> | undefined = await chrome.runtime.sendMessage(request);
  if (!reply) throw new Error('Work Radar did not answer.');
  if ('failure' in reply) throw new Error(reply.failure);
  return reply.value;
};

export const requestJiraTransitions = (issueKey: string): Promise<JiraTransition[]> =>
  sendJiraRequest({ type: JIRA_TRANSITIONS_MESSAGE, issueKey });

export const requestJiraMove = (issueKey: string, transitionId: string): Promise<void> =>
  sendJiraRequest({ type: JIRA_MOVE_MESSAGE, issueKey, transitionId });
