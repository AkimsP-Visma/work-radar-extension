import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClients } from '../src/shared/clients.ts';

const noEmail = { jiraEmail: '' };
const noTokens = { github: '', jira: '' };

test('creates no clients when nothing is configured', () => {
  const { githubClient, jiraClient } = createClients(noEmail, noTokens);

  assert.equal(githubClient, null);
  assert.equal(jiraClient, null);
});

test('creates the GitHub client from a token alone', () => {
  const { githubClient, jiraClient } = createClients(noEmail, { ...noTokens, github: 'ghp_x' });

  assert.notEqual(githubClient, null);
  assert.equal(jiraClient, null);
});

test('needs both email and token for the Jira client', () => {
  assert.equal(createClients({ jiraEmail: 'me@example.com' }, noTokens).jiraClient, null);
  assert.equal(createClients(noEmail, { ...noTokens, jira: 'tok' }).jiraClient, null);
  assert.notEqual(createClients({ jiraEmail: 'me@example.com' }, { ...noTokens, jira: 'tok' }).jiraClient, null);
});

test('ignores whitespace-only credentials', () => {
  const { githubClient, jiraClient } = createClients({ jiraEmail: ' ' }, { github: '   ', jira: ' ' });

  assert.equal(githubClient, null);
  assert.equal(jiraClient, null);
});
