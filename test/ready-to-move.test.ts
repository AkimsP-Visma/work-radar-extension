import { test } from 'node:test';
import assert from 'node:assert/strict';
import { issueReadyReason, pullRequestReadyReason } from '../src/shared/ready-to-move.ts';
import type { PullRequestCounts } from '../src/shared/pull-request-counts.ts';
import type { GithubItem, JiraItem } from '../src/shared/types.ts';

const pullRequest = (fields: Partial<GithubItem> = {}): GithubItem => ({
  source: 'github',
  id: 'pr-1',
  title: 'PR',
  url: 'https://github.com/o/r/pull/1',
  repository: 'o/r',
  number: 1,
  labels: [],
  isDraft: false,
  reviewStatus: 'APPROVED',
  hasConflicts: false,
  checkState: 'SUCCESS',
  author: 'me',
  createdAt: '2026-12-01T08:00:00.000Z',
  updatedAt: '2026-12-01T08:00:00.000Z',
  ...fields,
});

const issue = (status: string): JiraItem => ({
  source: 'jira',
  id: 'A-1',
  key: 'A-1',
  title: 'Issue',
  url: 'https://example.atlassian.net/browse/A-1',
  status,
  statusCategory: 'indeterminate',
  priority: null,
  issueType: 'Task',
  labels: [],
  isFlagged: false,
  updatedAt: '2026-12-01T08:00:00.000Z',
});

const counts = (fields: Partial<PullRequestCounts>): PullRequestCounts => ({ open: 0, draft: 0, merged: 0, approved: 0, ...fields });

test('an approved pull request with passing checks is ready to merge', () => {
  assert.match(pullRequestReadyReason(pullRequest()) ?? '', /ready to merge/i);
});

test('a pull request nobody reviews and nobody is asked to review is ready to get a reviewer or be merged', () => {
  assert.match(pullRequestReadyReason(pullRequest({ reviewStatus: null })) ?? '', /add a reviewer or merge/i);
});

test('a pull request is not ready while a review is pending, changes are requested, checks do not pass or it conflicts', () => {
  const blockers: Partial<GithubItem>[] = [
    { reviewStatus: 'PENDING' },
    { reviewStatus: 'CHANGES_REQUESTED' },
    { checkState: 'PENDING' },
    { checkState: 'FAILURE' },
    { checkState: null },
    { hasConflicts: true },
  ];
  for (const blocker of blockers) assert.equal(pullRequestReadyReason(pullRequest(blocker)), null, JSON.stringify(blocker));
});

test('an issue with an open pull request that is still before Code Review should move to Code Review', () => {
  for (const status of ['Open', 'To Do', 'Ready for grooming', 'Ready for dev', 'In design', 'In Progress']) {
    assert.match(issueReadyReason(issue(status), counts({ open: 1 })) ?? '', /Code Review/, status);
  }
});

test('an issue with an open pull request is left alone from Code Review on, in Test NOK and in an unknown status', () => {
  for (const status of ['Code Review', 'Waiting to Merge', 'Ready for Test', 'Test NOK', 'Something new']) {
    assert.equal(issueReadyReason(issue(status), counts({ open: 1 })), null, status);
  }
});

test('a draft pull request alone does not move an issue', () => {
  assert.equal(issueReadyReason(issue('In Progress'), counts({ draft: 1 })), null);
});

test('an issue whose pull requests are all merged but is still before Ready for Test should move to Ready for Test', () => {
  for (const status of ['In Progress', 'Code Review', 'Waiting to Merge']) {
    assert.match(issueReadyReason(issue(status), counts({ merged: 2 })) ?? '', /Ready for Test/, status);
  }
});

test('an issue is left alone when a pull request is still open or draft, none is merged, or the status is Test NOK or later', () => {
  assert.equal(issueReadyReason(issue('Code Review'), counts({ merged: 1, draft: 1 })), null);
  assert.equal(issueReadyReason(issue('In Progress'), counts({})), null);
  assert.equal(issueReadyReason(issue('Code Review'), undefined), null);
  for (const status of ['Test NOK', 'Ready for Test', 'Testing', 'PO ACCEPTANCE']) {
    assert.equal(issueReadyReason(issue(status), counts({ merged: 1 })), null, status);
  }
});

test('a draft pull request whose checks passed can be marked ready for review', () => {
  assert.match(pullRequestReadyReason(pullRequest({ isDraft: true, reviewStatus: null })) ?? '', /ready for review/i);
});

test('a draft pull request that conflicts or whose checks do not pass is left alone', () => {
  assert.equal(pullRequestReadyReason(pullRequest({ isDraft: true, hasConflicts: true })), null);
  assert.equal(pullRequestReadyReason(pullRequest({ isDraft: true, checkState: 'FAILURE' })), null);
  assert.equal(pullRequestReadyReason(pullRequest({ isDraft: true, checkState: null })), null);
});

test('an issue in Code Review whose pull requests are all approved and passing should move to Waiting to Merge', () => {
  assert.match(issueReadyReason(issue('Code Review'), counts({ open: 2, approved: 2, merged: 1 })) ?? '', /Waiting to Merge/);
});

test('an issue in Code Review is left alone while a pull request is not approved, is a draft, or the issue is in another status', () => {
  assert.equal(issueReadyReason(issue('Code Review'), counts({ open: 2, approved: 1 })), null);
  assert.equal(issueReadyReason(issue('Code Review'), counts({ open: 1, approved: 1, draft: 1 })), null);
  assert.equal(issueReadyReason(issue('Waiting to Merge'), counts({ open: 1, approved: 1 })), null);
});

test('an issue in Code Review that no pull request is linked to should get one', () => {
  assert.match(issueReadyReason(issue('Code Review'), counts({})) ?? '', /no pull request/i);
});

test('an issue is not reported as having no pull request when they could not be counted or it is in another status', () => {
  assert.equal(issueReadyReason(issue('Code Review'), undefined), null);
  assert.equal(issueReadyReason(issue('In Progress'), counts({})), null);
  assert.equal(issueReadyReason(issue('Waiting to Merge'), counts({})), null);
});
