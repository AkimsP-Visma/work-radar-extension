import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answerJiraRequest } from '../src/background/jira-requests.ts';
import type { JiraClient } from '../src/shared/jira-client.ts';
import { isJiraRequest, JIRA_MOVE_MESSAGE, JIRA_TRANSITIONS_MESSAGE } from '../src/shared/messages.ts';

const transitions = [{ id: '31', targetStatus: 'Done' }];

const fakeClient = (overrides: Partial<JiraClient> = {}): JiraClient => ({
  searchIssues: async () => [],
  getTransitions: async () => transitions,
  transitionIssue: async () => {},
  ...overrides,
});

test('answers a transitions request with the issue transitions', async () => {
  const reply = await answerJiraRequest(
    { type: JIRA_TRANSITIONS_MESSAGE, issueKey: 'NUMO-1' },
    async () => fakeClient(),
  );

  assert.deepEqual(reply, { value: transitions });
});

test('moves the issue it is asked to move', async () => {
  const moves: string[] = [];
  const client = fakeClient({ transitionIssue: async (issueKey, id) => void moves.push(`${issueKey}:${id}`) });

  const reply = await answerJiraRequest(
    { type: JIRA_MOVE_MESSAGE, issueKey: 'NUMO-1', transitionId: '31' },
    async () => client,
  );

  assert.deepEqual(moves, ['NUMO-1:31']);
  assert.ok('value' in reply);
});

test('fails when no Jira credentials are saved', async () => {
  const reply = await answerJiraRequest({ type: JIRA_TRANSITIONS_MESSAGE, issueKey: 'NUMO-1' }, async () => null);

  assert.deepEqual(reply, { failure: 'Jira credentials are not set.' });
});

test('reports the failure message when Jira refuses', async () => {
  const client = fakeClient({
    transitionIssue: async () => {
      throw new Error('Jira refused the move (400).');
    },
  });

  const reply = await answerJiraRequest(
    { type: JIRA_MOVE_MESSAGE, issueKey: 'NUMO-1', transitionId: '31' },
    async () => client,
  );

  assert.deepEqual(reply, { failure: 'Jira refused the move (400).' });
});

test('reports the failure when the client cannot be made', async () => {
  const reply = await answerJiraRequest({ type: JIRA_TRANSITIONS_MESSAGE, issueKey: 'NUMO-1' }, async () => {
    throw new Error('unreadable');
  });

  assert.deepEqual(reply, { failure: 'unreadable' });
});

test('recognizes only well-formed Jira requests', () => {
  assert.equal(isJiraRequest({ type: JIRA_TRANSITIONS_MESSAGE, issueKey: 'NUMO-1' }), true);
  assert.equal(isJiraRequest({ type: JIRA_MOVE_MESSAGE, issueKey: 'NUMO-1', transitionId: '31' }), true);
  assert.equal(isJiraRequest({ type: JIRA_MOVE_MESSAGE }), false);
  assert.equal(isJiraRequest({ type: 'other', issueKey: 'NUMO-1' }), false);
  assert.equal(isJiraRequest('work-radar:refresh'), false);
  assert.equal(isJiraRequest(null), false);
});
