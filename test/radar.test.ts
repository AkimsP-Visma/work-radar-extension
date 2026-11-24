import { test } from 'node:test';
import assert from 'node:assert/strict';
import { refreshRadar, countBadge, badgeText } from '../src/shared/radar.ts';

const settings = { jiraFilterJql: 'project = ABC' };
const NOW = new Date('2026-11-24T10:00:00Z');

const githubItems = (...numbers) => numbers.map((number) => ({ source: 'github', id: `pr-${number}` }));
const jiraItems = (...keys) =>
  keys.map((key) => ({ source: 'jira', id: key, key, status: 'In Progress' }));

const workingGithub = {
  fetchPullRequests: async () => ({ reviewRequested: githubItems(1), authored: githubItems(2, 3) }),
  fetchPullRequestCounts: async (keys) =>
    Object.fromEntries(keys.map((key) => [key, { open: 1, draft: 0, merged: 0 }])),
};

const workingJira = {
  searchIssues: async (jql) =>
    jql === 'project = ABC' ? jiraItems('ABC-9') : jiraItems('ABC-1', 'ABC-2'),
};

const failing = (message) => async () => {
  throw new Error(message);
};

test('collects all four sections when both sources work', async () => {
  const snapshot = await refreshRadar({ settings, githubClient: workingGithub, jiraClient: workingJira, now: NOW });

  assert.equal(snapshot.sections.reviewRequested.length, 1);
  assert.equal(snapshot.sections.authored.length, 2);
  assert.equal(snapshot.sections.jiraAssigned.length, 2);
  assert.equal(snapshot.sections.jiraFilter.length, 1);
  assert.deepEqual(snapshot.errors, {});
  assert.equal(snapshot.refreshedAt, NOW.toISOString());
});

test('keeps Jira sections when GitHub fails', async () => {
  const brokenGithub = { fetchPullRequests: failing('GitHub is down') };

  const snapshot = await refreshRadar({ settings, githubClient: brokenGithub, jiraClient: workingJira, now: NOW });

  assert.deepEqual(snapshot.sections.reviewRequested, []);
  assert.equal(snapshot.sections.jiraAssigned.length, 2);
  assert.equal(snapshot.errors.github, 'GitHub is down');
  assert.equal(snapshot.errors.jira, undefined);
});

test('keeps GitHub sections when Jira fails', async () => {
  const brokenJira = { searchIssues: failing('Jira is down') };

  const snapshot = await refreshRadar({ settings, githubClient: workingGithub, jiraClient: brokenJira, now: NOW });

  assert.equal(snapshot.sections.reviewRequested.length, 1);
  assert.deepEqual(snapshot.sections.jiraAssigned, []);
  assert.equal(snapshot.errors.jira, 'Jira is down');
});

test('skips sources that are not configured', async () => {
  const snapshot = await refreshRadar({ settings, githubClient: null, jiraClient: null, now: NOW });

  assert.deepEqual(snapshot.errors, {});
  assert.deepEqual(snapshot.sections.reviewRequested, []);
  assert.deepEqual(snapshot.sections.jiraFilter, []);
});

test('skips the Jira filter section when no filter is configured', async () => {
  const searchedQueries = [];
  const jiraClient = { searchIssues: async (jql) => { searchedQueries.push(jql); return []; } };

  await refreshRadar({ settings: { jiraFilterJql: '' }, githubClient: null, jiraClient, now: NOW });

  assert.equal(searchedQueries.length, 1);
});

test('badge counts reviews, not other assigned or authored work', async () => {
  const snapshot = await refreshRadar({ settings, githubClient: workingGithub, jiraClient: workingJira, now: NOW });

  assert.equal(countBadge(snapshot), 1);
});

const snapshotWith = (itemCount: number, errors: Record<string, string> = {}) => ({
  sections: {
    reviewRequested: Array.from({ length: itemCount }, (_, index) => ({ id: `pr-${index}` })),
    authored: [],
    jiraAssigned: [],
    jiraFilter: [],
  },
  errors,
  refreshedAt: NOW.toISOString(),
});

test('badge text shows the item count', () => {
  assert.equal(badgeText(snapshotWith(3) as never), '3');
});

test('badge text is empty when nothing is waiting and nothing failed', () => {
  assert.equal(badgeText(snapshotWith(0) as never), '');
});

test('badge text warns when GitHub failed and nothing is shown', () => {
  assert.equal(badgeText(snapshotWith(0, { github: 'down' }) as never), '!');
});

test('badge text warns when Jira failed, because Jira feeds the badge', () => {
  assert.equal(badgeText(snapshotWith(0, { jira: 'down' }) as never), '!');
});

test('badge text warns instead of a count it can no longer trust', () => {
  assert.equal(badgeText(snapshotWith(2, { jira: 'down' }) as never), '!');
});

test('badge text ignores items outside the review section', () => {
  const snapshot = snapshotWith(0);
  snapshot.sections.authored = [{ id: 'pr-9' }];
  snapshot.sections.jiraAssigned = [{ source: 'jira', id: 'ABC-1', status: 'In Progress' }];

  assert.equal(badgeText(snapshot as never), '');
});

const jiraIssue = (key: string, status: string) => ({ source: 'jira', id: key, status });

test('badge adds assigned Jira issues in Test NOK to the reviews', () => {
  const snapshot = snapshotWith(1);
  snapshot.sections.jiraAssigned = [jiraIssue('A-1', 'Test NOK'), jiraIssue('A-2', 'In Progress')];

  assert.equal(badgeText(snapshot as never), '2');
});

test('badge matches Test NOK ignoring letter case', () => {
  const snapshot = snapshotWith(0);
  snapshot.sections.jiraAssigned = [jiraIssue('A-1', 'test nok')];

  assert.equal(badgeText(snapshot as never), '1');
});

test('badge does not count Test NOK issues of the filter section a second time', () => {
  const snapshot = snapshotWith(0);
  snapshot.sections.jiraFilter = [jiraIssue('A-1', 'Test NOK')];

  assert.equal(badgeText(snapshot as never), '');
});

test('records pull request counts for every Jira issue key once', async () => {
  const snapshot = await refreshRadar({ settings, githubClient: workingGithub, jiraClient: workingJira, now: NOW });

  assert.deepEqual(Object.keys(snapshot.pullRequestCounts).sort(), ['ABC-1', 'ABC-2', 'ABC-9']);
});

test('keeps the rest of the snapshot when counting pull requests fails', async () => {
  const githubClient = { ...workingGithub, fetchPullRequestCounts: failing('search limit') };
  const originalError = console.error;
  console.error = () => {};
  const snapshot = await refreshRadar({ settings, githubClient, jiraClient: workingJira, now: NOW });
  console.error = originalError;

  assert.deepEqual(snapshot.pullRequestCounts, {});
  assert.equal(snapshot.sections.jiraAssigned.length, 2);
  assert.deepEqual(snapshot.errors, {});
});

test('records no pull request counts when a source is missing', async () => {
  const snapshot = await refreshRadar({ settings, githubClient: null, jiraClient: workingJira, now: NOW });

  assert.deepEqual(snapshot.pullRequestCounts, {});
});
