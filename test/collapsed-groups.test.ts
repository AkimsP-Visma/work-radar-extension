import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isCollapsed, toggleCollapsed } from '../src/shared/collapsed-groups.ts';

test('a status is expanded until it is toggled', () => {
  assert.equal(isCollapsed([], 'Testing'), false);
});

test('toggling collapses an expanded status and expands it again', () => {
  const collapsed = toggleCollapsed([], 'Testing');
  assert.equal(isCollapsed(collapsed, 'Testing'), true);

  assert.equal(isCollapsed(toggleCollapsed(collapsed, 'Testing'), 'Testing'), false);
});

test('statuses are matched ignoring letter case', () => {
  assert.equal(isCollapsed(toggleCollapsed([], 'PO ACCEPTANCE'), 'po acceptance'), true);
});

test('toggling one status leaves the others as they were', () => {
  const collapsed = toggleCollapsed(toggleCollapsed([], 'Open'), 'Testing');

  assert.equal(isCollapsed(collapsed, 'Open'), true);
  assert.equal(isCollapsed(toggleCollapsed(collapsed, 'Testing'), 'Open'), true);
});
