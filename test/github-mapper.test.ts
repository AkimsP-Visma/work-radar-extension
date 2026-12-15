import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapPullRequestNodes } from '../src/shared/github-mapper.ts';

const fullNode = {
  __typename: 'PullRequest',
  title: 'Fix the thing',
  url: 'https://github.com/acme/widgets/pull/7',
  number: 7,
  isDraft: false,
  createdAt: '2026-11-20T10:00:00Z',
  updatedAt: '2026-11-23T08:00:00Z',
  mergeable: 'CONFLICTING',
  reviewRequests: { totalCount: 0 },
  latestOpinionatedReviews: { nodes: [{ state: 'CHANGES_REQUESTED' }, { state: 'APPROVED' }] },
  author: { login: 'octocat' },
  repository: { nameWithOwner: 'acme/widgets' },
  labels: { nodes: [{ name: 'bug', color: 'd73a4a' }, { name: 'urgent', color: 'E99695' }] },
  commits: { nodes: [{ commit: { statusCheckRollup: { state: 'FAILURE' } } }] },
};

test('maps a full pull request node into a work item', () => {
  const [item] = mapPullRequestNodes([fullNode]);

  assert.deepEqual(item, {
    source: 'github',
    id: 'https://github.com/acme/widgets/pull/7',
    title: 'Fix the thing',
    url: 'https://github.com/acme/widgets/pull/7',
    repository: 'acme/widgets',
    number: 7,
    labels: [
      { name: 'bug', color: '#d73a4a' },
      { name: 'urgent', color: '#e99695' },
    ],
    isDraft: false,
    reviewStatus: 'CHANGES_REQUESTED',
    hasConflicts: true,
    checkState: 'FAILURE',
    author: 'octocat',
    createdAt: '2026-11-20T10:00:00Z',
    updatedAt: '2026-11-23T08:00:00Z',
  });
});

test('uses null for review status and check state when there is nothing to show', () => {
  const node = {
    ...fullNode,
    mergeable: 'MERGEABLE',
    latestOpinionatedReviews: { nodes: [] },
    commits: { nodes: [] },
  };

  const [item] = mapPullRequestNodes([node]);

  assert.equal(item.reviewStatus, null);
  assert.equal(item.hasConflicts, false);
  assert.equal(item.checkState, null);
});

test('drops search nodes that are not pull requests', () => {
  const items = mapPullRequestNodes([{}, fullNode, { __typename: 'Issue' }]);

  assert.equal(items.length, 1);
  assert.equal(items[0].number, 7);
});

test('drops a label color that is not a six digit hex value', () => {
  const node = { ...fullNode, labels: { nodes: [{ name: 'odd', color: 'red; background:url(x)' }] } };

  const [item] = mapPullRequestNodes([node]);

  assert.deepEqual(item.labels, [{ name: 'odd', color: null }]);
});

test('keeps a ghost author readable when the account was deleted', () => {
  const [item] = mapPullRequestNodes([{ ...fullNode, author: null }]);

  assert.equal(item.author, 'ghost');
});
