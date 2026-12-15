import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countPullRequests, summarizePullRequests } from '../src/shared/pull-request-counts.ts';

test('counts open, draft and merged pull requests and leaves closed ones out', () => {
  const nodes = [
    { state: 'OPEN', isDraft: false },
    { state: 'OPEN', isDraft: false },
    { state: 'OPEN', isDraft: true },
    { state: 'MERGED', isDraft: false },
    { state: 'CLOSED', isDraft: false },
  ];

  assert.deepEqual(countPullRequests(nodes), { open: 2, draft: 1, merged: 1, approved: 0 });
});

test('ignores search results that are not pull requests', () => {
  assert.deepEqual(countPullRequests([{}, { state: 'OPEN', isDraft: false }]), { open: 1, draft: 0, merged: 0, approved: 0 });
});

test('summarizes only the states that have pull requests, open first', () => {
  assert.deepEqual(summarizePullRequests({ open: 2, draft: 0, merged: 1, approved: 0 }), [
    { state: 'open', text: '2 open PRs' },
    { state: 'merged', text: '1 merged PR' },
  ]);
  assert.deepEqual(summarizePullRequests({ open: 0, draft: 0, merged: 0, approved: 0 }), []);
  assert.deepEqual(summarizePullRequests(undefined), []);
});

const openNode = (fields: Record<string, unknown>) => ({
  state: 'OPEN',
  isDraft: false,
  mergeable: 'MERGEABLE',
  reviewRequests: { totalCount: 0 },
  latestOpinionatedReviews: { nodes: [{ state: 'APPROVED' }] },
  commits: { nodes: [{ commit: { statusCheckRollup: { state: 'SUCCESS' } } }] },
  ...fields,
});

test('counts an open pull request as approved when it is approved, its checks passed and nothing blocks it', () => {
  const nodes = [
    openNode({}),
    openNode({ isDraft: true }),
    openNode({ mergeable: 'CONFLICTING' }),
    openNode({ reviewRequests: { totalCount: 1 } }),
    openNode({ latestOpinionatedReviews: { nodes: [] } }),
    openNode({ commits: { nodes: [{ commit: { statusCheckRollup: { state: 'PENDING' } } }] } }),
    { ...openNode({}), state: 'MERGED' },
  ];

  assert.deepEqual(countPullRequests(nodes), { open: 5, draft: 1, merged: 1, approved: 1 });
});
