import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planAnnouncements } from '../src/shared/announcements.ts';
import type { Snapshot } from '../src/shared/types.ts';

const pullRequest = (number: number) => ({ source: 'github', id: `pr-${number}`, title: `PR ${number}` });

const snapshotWith = (reviews: unknown[], errors: Snapshot['errors'] = {}): Snapshot =>
  ({
    sections: { reviewRequested: reviews, authored: [], jiraAssigned: [], jiraFilter: [] },
    errors,
    refreshedAt: '2026-11-24T08:00:00.000Z',
  }) as unknown as Snapshot;

const announcedIdsOf = (plan: ReturnType<typeof planAnnouncements>) => plan.announce.map(({ item }) => item.id);

test('the first refresh only records what is waiting, so it announces nothing', () => {
  const plan = planAnnouncements(null, snapshotWith([pullRequest(1)]));

  assert.deepEqual(plan.announce, []);
  assert.deepEqual(plan.knownIds, ['pr-1']);
});

test('announces an item that was not waiting before', () => {
  const plan = planAnnouncements(['pr-1'], snapshotWith([pullRequest(1), pullRequest(2)]));

  assert.deepEqual(announcedIdsOf(plan), ['pr-2']);
  assert.deepEqual(plan.knownIds, ['pr-1', 'pr-2']);
});

test('does not announce an item twice', () => {
  const plan = planAnnouncements(['pr-1'], snapshotWith([pullRequest(1)]));

  assert.deepEqual(plan.announce, []);
});

test('announces an item again after it left and came back', () => {
  const afterLeaving = planAnnouncements(['pr-1'], snapshotWith([]));
  const afterReturning = planAnnouncements(afterLeaving.knownIds, snapshotWith([pullRequest(1)]));

  assert.deepEqual(announcedIdsOf(afterReturning), ['pr-1']);
});

test('a failed refresh announces nothing and keeps what was known, so recovery does not repeat items', () => {
  const failed = planAnnouncements(['pr-1'], snapshotWith([], { github: 'down' }));
  const recovered = planAnnouncements(failed.knownIds, snapshotWith([pullRequest(1)]));

  assert.deepEqual(failed.announce, []);
  assert.deepEqual(recovered.announce, []);
});
