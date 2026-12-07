import type { JiraClient } from '../shared/jira-client.ts';
import { JIRA_MOVE_MESSAGE, type WorkerReply, type JiraRequest } from '../shared/messages.ts';

const callJira = async (client: JiraClient, request: JiraRequest): Promise<unknown> => {
  if (request.type === JIRA_MOVE_MESSAGE) return client.transitionIssue(request.issueKey, request.transitionId);
  return client.getTransitions(request.issueKey);
};

export const answerJiraRequest = async (
  request: JiraRequest,
  loadJiraClient: () => Promise<JiraClient | null>,
): Promise<WorkerReply<unknown>> => {
  try {
    const client = await loadJiraClient();
    if (!client) throw new Error('Jira credentials are not set.');
    return { value: await callJira(client, request) };
  } catch (error) {
    return { failure: error instanceof Error ? error.message : String(error) };
  }
};
