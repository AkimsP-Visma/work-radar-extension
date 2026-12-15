import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deriveReviewStatus } from '../src/shared/review-status.ts';

test('is pending while at least one reviewer is still asked', () => {
  assert.equal(deriveReviewStatus(1, []), 'PENDING');
  assert.equal(deriveReviewStatus(2, ['APPROVED']), 'PENDING');
});

test('is approved when everyone asked has approved', () => {
  assert.equal(deriveReviewStatus(0, ['APPROVED', 'APPROVED']), 'APPROVED');
});

test('changes requested outranks pending and approved', () => {
  assert.equal(deriveReviewStatus(1, ['CHANGES_REQUESTED']), 'CHANGES_REQUESTED');
  assert.equal(deriveReviewStatus(0, ['APPROVED', 'CHANGES_REQUESTED']), 'CHANGES_REQUESTED');
});

test('has no status when nobody reviewed and nobody is asked', () => {
  assert.equal(deriveReviewStatus(0, []), null);
});
