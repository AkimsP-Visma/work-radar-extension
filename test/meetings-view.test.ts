import { test } from 'node:test';
import assert from 'node:assert/strict';
import { meetingsView } from '../src/shared/meetings-view.ts';

const CALENDAR = { meetings: [], failure: null };

test('shows the loading state while no meetings have been read', { meta: { verifies: ['S-8KNJPB', 'S-11MQ2M'] } }, () => {
  assert.deepEqual(meetingsView(true, undefined), { kind: 'loading' });
});

test('shows nothing, not the loading state, while the calendar is turned off', { meta: { verifies: ['S-Q7WJ2Y'] } }, () => {
  assert.deepEqual(meetingsView(false, undefined), { kind: 'hidden' });
});

test('hides meetings left in the snapshot once the calendar is turned off', () => {
  assert.deepEqual(meetingsView(false, CALENDAR), { kind: 'hidden' });
});

test('shows nothing until the setting is loaded', () => {
  assert.deepEqual(meetingsView(null, undefined), { kind: 'hidden' });
});

test('shows the meetings once they are read', () => {
  assert.deepEqual(meetingsView(true, CALENDAR), { kind: 'ready', calendar: CALENDAR });
});
