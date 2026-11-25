import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sweepDelaySeconds, sweepPeriodSeconds } from '../src/shared/sweep-phase.ts';

const MILLISECONDS_PER_SECOND = 1000;

test('the sweep starts partway through its turn, as far in as the clock is into the period', () => {
  const thirtySecondsIn = 30 * MILLISECONDS_PER_SECOND;
  assert.equal(sweepDelaySeconds(thirtySecondsIn, 120), -30);
});

test('the sweep is back at its start when the clock is a whole number of periods', () => {
  const threePeriods = 3 * 120 * MILLISECONDS_PER_SECOND;
  assert.equal(sweepDelaySeconds(threePeriods, 120), -0);
});

test('fractions of a second are kept', () => {
  assert.equal(sweepDelaySeconds(120_500, 120), -0.5);
});

test('two views opened at the same moment get the same phase', () => {
  const now = 1_764_000_123_456;
  assert.equal(sweepDelaySeconds(now, 60), sweepDelaySeconds(now, 60));
});

test('the alert sweep turns twice as fast as the calm one', () => {
  assert.equal(sweepPeriodSeconds(false), 120);
  assert.equal(sweepPeriodSeconds(true), 60);
});
