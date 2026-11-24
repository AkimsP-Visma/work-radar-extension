import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupByStatus, isActionableStatus, statusColor, STATUS_DEFINITIONS } from '../src/shared/jira-statuses.ts';
import type { GithubItem, JiraItem } from '../src/shared/types.ts';

const issue = (key: string, status: string): JiraItem => ({
  source: 'jira',
  id: key,
  key,
  title: `Issue ${key}`,
  url: `https://example.atlassian.net/browse/${key}`,
  status,
  statusCategory: 'indeterminate',
  priority: null,
  issueType: 'Task',
  labels: [],
  updatedAt: '2026-11-23T08:00:00.000+0000',
});

const keysOf = (items: JiraItem[]) => items.map((item) => item.key);

test('knows the workflow statuses in their workflow order', () => {
  assert.deepEqual(
    STATUS_DEFINITIONS.map((definition) => definition.name),
    [
      'Open',
      'To Do',
      'Ready for grooming',
      'Ready for dev',
      'In design',
      'Test NOK',
      'In Progress',
      'Awaiting Support',
      'Code Review',
      'Waiting to Merge',
      'Ready for Test',
      'Testing',
      'PO ACCEPTANCE',
    ],
  );
});

test('orders groups by the workflow, not by the order of the issues', () => {
  const groups = groupByStatus([
    issue('A-1', 'Testing'),
    issue('A-2', 'Open'),
    issue('A-3', 'Code Review'),
  ]);

  assert.deepEqual(groups.map((group) => group.status), ['Open', 'Code Review', 'Testing']);
});

test('keeps the incoming order of issues inside a group', () => {
  const groups = groupByStatus([
    issue('A-1', 'In Progress'),
    issue('A-2', 'Open'),
    issue('A-3', 'In Progress'),
    issue('A-4', 'In Progress'),
  ]);

  assert.deepEqual(keysOf(groups[1].items), ['A-1', 'A-3', 'A-4']);
});

test('puts statuses outside the workflow after the known ones, in order of appearance', () => {
  const groups = groupByStatus([
    issue('A-1', 'Blocked'),
    issue('A-2', 'PO ACCEPTANCE'),
    issue('A-3', 'On hold'),
    issue('A-4', 'Blocked'),
  ]);

  assert.deepEqual(groups.map((group) => group.status), ['PO ACCEPTANCE', 'Blocked', 'On hold']);
  assert.deepEqual(keysOf(groups[1].items), ['A-1', 'A-4']);
});

test('matches status names regardless of letter case and keeps the reported spelling', () => {
  const groups = groupByStatus([issue('A-1', 'po acceptance'), issue('A-2', 'PO ACCEPTANCE')]);

  assert.equal(groups.length, 1);
  assert.equal(groups[0].status, 'po acceptance');
  assert.deepEqual(keysOf(groups[0].items), ['A-1', 'A-2']);
});

test('returns no groups for no issues', () => {
  assert.deepEqual(groupByStatus([]), []);
});

test('ignores items that are not Jira issues', () => {
  const pullRequest = { source: 'github', id: 'pr' } as unknown as GithubItem;

  assert.deepEqual(groupByStatus([pullRequest, issue('A-1', 'Open')]).map((group) => group.status), ['Open']);
});

test('gives every workflow status its own hex color', () => {
  const colors = STATUS_DEFINITIONS.map((definition) => definition.color);

  for (const color of colors) assert.match(color, /^#[0-9a-f]{6}$/);
  assert.equal(new Set(colors).size, colors.length);
});

test('looks a status color up regardless of letter case', () => {
  assert.equal(statusColor('test nok'), statusColor('Test NOK'));
  assert.notEqual(statusColor('Test NOK'), null);
});

test('marks Test NOK as a status that needs my action, regardless of letter case', () => {
  assert.equal(isActionableStatus('Test NOK'), true);
  assert.equal(isActionableStatus('test nok'), true);
});

test('does not mark other statuses as needing my action', () => {
  assert.equal(isActionableStatus('In Progress'), false);
  assert.equal(isActionableStatus('Blocked'), false);
});

test('has no color for a status outside the workflow', () => {
  assert.equal(statusColor('Blocked'), null);
});
