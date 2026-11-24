import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatAge } from '../src/shared/format-age.ts';

const NOW = new Date('2026-11-24T12:00:00Z');

test('shows minutes for items younger than an hour', () => {
  assert.equal(formatAge('2026-11-24T11:30:00Z', NOW), '30m');
});

test('shows hours for items younger than a day', () => {
  assert.equal(formatAge('2026-11-24T05:00:00Z', NOW), '7h');
});

test('shows days for older items', () => {
  assert.equal(formatAge('2026-11-20T12:00:00Z', NOW), '4d');
});

test('shows zero minutes instead of a negative age for clock skew', () => {
  assert.equal(formatAge('2026-11-24T12:00:30Z', NOW), '0m');
});

test('reads the offset format Jira uses', () => {
  assert.equal(formatAge('2026-11-23T12:00:00.000+0000', NOW), '1d');
});
