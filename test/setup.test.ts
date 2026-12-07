import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findMissingSetups } from '../src/shared/setup.ts';

const noEmail = { jiraEmail: '' };
const email = { jiraEmail: 'me@example.com' };
const nothingSaved = { github: false, jira: false };

const missingSources = (...args: Parameters<typeof findMissingSetups>) =>
  findMissingSetups(...args).map((setup) => setup.source);

test('reports both sources when nothing is configured', () => {
  assert.deepEqual(missingSources(noEmail, nothingSaved), ['github', 'jira']);
});

test('reports only Jira when GitHub is configured', () => {
  assert.deepEqual(missingSources(noEmail, { ...nothingSaved, github: true }), ['jira']);
});

test('reports only GitHub when Jira is configured', () => {
  assert.deepEqual(missingSources(email, { ...nothingSaved, jira: true }), ['github']);
});

test('reports Jira when only the email is filled in', () => {
  assert.deepEqual(missingSources(email, { ...nothingSaved, github: true }), ['jira']);
});

test('reports Jira when only its token is saved', () => {
  assert.deepEqual(missingSources(noEmail, { github: true, jira: true }), ['jira']);
});

test('reports nothing when everything is configured', () => {
  assert.deepEqual(missingSources(email, { github: true, jira: true }), []);
});

test('links GitHub to a classic token page prefilled with the repo scope', () => {
  const [github] = findMissingSetups(noEmail, nothingSaved);

  const url = new URL(github.tokenUrl);
  assert.equal(url.origin + url.pathname, 'https://github.com/settings/tokens/new');
  assert.equal(url.searchParams.get('scopes'), 'repo');
  assert.equal(url.searchParams.get('description'), 'Work Radar');
});

test('links Jira to the Atlassian API token page', () => {
  const [, jira] = findMissingSetups(noEmail, nothingSaved);

  assert.equal(jira.tokenUrl, 'https://id.atlassian.com/manage-profile/security/api-tokens');
});

test('names what is missing in a message the user can act on', () => {
  const [github, jira] = findMissingSetups(noEmail, nothingSaved);

  assert.match(github.message, /GitHub token/);
  assert.match(jira.message, /Jira email and API token/);
});
