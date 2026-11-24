import { test } from 'node:test';
import assert from 'node:assert/strict';
import { refreshRadar, countBadge, badgeText } from '../src/shared/radar.ts';

const settings = { jiraFilterJql: 'project = ABC' };
const NOW = new Date('2026-11-24T10:00:00Z');

const githubItems = (...numbers) => numbers.map((number) => ({ source: 'github', id: `pr-${number}` }));
const jiraItems = (...keys) => keys.map((key) => ({ source: 'jira', id: key }));

const workingGithub = {
  fetchPullRequests: async () => ({ reviewRequested: githubItems(1), authored: githubItems(2, 3) }),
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

test('badge counts only pull requests awaiting my review', async () => {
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

test('badge text ignores a Jira failure because Jira does not feed the badge', () => {
  assert.equal(badgeText(snapshotWith(0, { jira: 'down' }) as never), '');
});

test('badge text keeps the count when GitHub failed but items exist', () => {
  assert.equal(badgeText(snapshotWith(2, { github: 'down' }) as never), '2');
});

test('badge text ignores items outside the review section', () => {
  const snapshot = snapshotWith(0);
  snapshot.sections.authored = [{ id: 'pr-9' }];
  snapshot.sections.jiraAssigned = [{ id: 'ABC-1' }];

  assert.equal(badgeText(snapshot as never), '');
});
