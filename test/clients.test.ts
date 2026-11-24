import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClients } from '../src/shared/clients.ts';

const empty = { githubToken: '', jiraEmail: '', jiraToken: '', jiraFilterJql: '' };

test('creates no clients when nothing is configured', () => {
  const { githubClient, jiraClient } = createClients(empty);

  assert.equal(githubClient, null);
  assert.equal(jiraClient, null);
});

test('creates the GitHub client from a token alone', () => {
  const { githubClient, jiraClient } = createClients({ ...empty, githubToken: 'ghp_x' });

  assert.notEqual(githubClient, null);
  assert.equal(jiraClient, null);
});

test('needs both email and token for the Jira client', () => {
  assert.equal(createClients({ ...empty, jiraEmail: 'me@example.com' }).jiraClient, null);
  assert.equal(createClients({ ...empty, jiraToken: 'tok' }).jiraClient, null);
  assert.notEqual(
    createClients({ ...empty, jiraEmail: 'me@example.com', jiraToken: 'tok' }).jiraClient,
    null,
  );
});

test('ignores whitespace-only credentials', () => {
  const { githubClient, jiraClient } = createClients({
    ...empty,
    githubToken: '   ',
    jiraEmail: ' ',
    jiraToken: ' ',
  });

  assert.equal(githubClient, null);
  assert.equal(jiraClient, null);
});
