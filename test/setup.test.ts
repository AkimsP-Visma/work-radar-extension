import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findMissingSetups } from '../src/shared/setup.ts';

const empty = { githubToken: '', jiraEmail: '', jiraToken: '', jiraFilterJql: '' };
const configuredJira = { jiraEmail: 'me@example.com', jiraToken: 'tok' };

test('reports both sources when nothing is configured', () => {
  const missing = findMissingSetups(empty);

  assert.deepEqual(missing.map((setup) => setup.source), ['github', 'jira']);
});

test('reports only Jira when GitHub is configured', () => {
  const missing = findMissingSetups({ ...empty, githubToken: 'ghp_x' });

  assert.deepEqual(missing.map((setup) => setup.source), ['jira']);
});

test('reports only GitHub when Jira is configured', () => {
  const missing = findMissingSetups({ ...empty, ...configuredJira });

  assert.deepEqual(missing.map((setup) => setup.source), ['github']);
});

test('reports Jira when only the email is filled in', () => {
  const missing = findMissingSetups({ ...empty, githubToken: 'ghp_x', jiraEmail: 'me@example.com' });

  assert.deepEqual(missing.map((setup) => setup.source), ['jira']);
});

test('reports nothing when everything is configured', () => {
  assert.deepEqual(findMissingSetups({ ...empty, githubToken: 'ghp_x', ...configuredJira }), []);
});

test('links GitHub to a classic token page prefilled with the repo scope', () => {
  const [github] = findMissingSetups(empty);

  const url = new URL(github.tokenUrl);
  assert.equal(url.origin + url.pathname, 'https://github.com/settings/tokens/new');
  assert.equal(url.searchParams.get('scopes'), 'repo');
  assert.equal(url.searchParams.get('description'), 'Work Radar');
});

test('links Jira to the Atlassian API token page', () => {
  const [, jira] = findMissingSetups(empty);

  assert.equal(jira.tokenUrl, 'https://id.atlassian.com/manage-profile/security/api-tokens');
});

test('names what is missing in a message the user can act on', () => {
  const [github, jira] = findMissingSetups(empty);

  assert.match(github.message, /GitHub token/);
  assert.match(jira.message, /Jira email and API token/);
});
