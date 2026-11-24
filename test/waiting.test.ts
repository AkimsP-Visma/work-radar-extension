import { test } from 'node:test';
import assert from 'node:assert/strict';
import { badgeTitle, waitingItems } from '../src/shared/waiting.ts';
import type { Snapshot } from '../src/shared/types.ts';

const pullRequest = (number: number) => ({ source: 'github', id: `pr-${number}`, title: `PR ${number}` });
const issue = (key: string, status: string) => ({ source: 'jira', id: key, key, title: `Issue ${key}`, status });

const snapshotWith = (
  sections: Partial<Record<keyof Snapshot['sections'], unknown[]>>,
  errors: Snapshot['errors'] = {},
): Snapshot =>
  ({
    sections: { reviewRequested: [], authored: [], jiraAssigned: [], jiraFilter: [], ...sections },
    errors,
    refreshedAt: '2026-11-24T08:00:00.000Z',
  }) as unknown as Snapshot;

test('waiting items are requested reviews and assigned issues in Test NOK, each with its reason', () => {
  const snapshot = snapshotWith({
    reviewRequested: [pullRequest(1)],
    authored: [pullRequest(2)],
    jiraAssigned: [issue('A-1', 'test nok'), issue('A-2', 'In Progress')],
    jiraFilter: [issue('A-3', 'Test NOK')],
  });

  assert.deepEqual(
    waitingItems(snapshot).map(({ item, reason }) => [item.id, reason]),
    [
      ['pr-1', 'Review requested'],
      ['A-1', 'Test NOK'],
    ],
  );
});

test('title lists each reason with its count', () => {
  const snapshot = snapshotWith({
    reviewRequested: [pullRequest(1), pullRequest(2)],
    jiraAssigned: [issue('A-1', 'Test NOK')],
  });

  assert.equal(badgeTitle(snapshot), 'Work Radar\nReview requested: 2\nTest NOK: 1');
});

test('title says that nothing waits when nothing does', () => {
  assert.equal(badgeTitle(snapshotWith({})), 'Work Radar\nNothing waits on you');
});

test('title shows the failure of each failed source instead of counts', () => {
  const snapshot = snapshotWith(
    { reviewRequested: [pullRequest(1)] },
    { github: 'Bad credentials', jira: 'HTTP 401' },
  );

  assert.equal(badgeTitle(snapshot), 'Work Radar\nGitHub failed: Bad credentials\nJira failed: HTTP 401');
});
