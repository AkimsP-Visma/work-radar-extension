import type { ReviewStatus } from './types.ts';

export type OpinionatedReviewState = 'APPROVED' | 'CHANGES_REQUESTED';

// Changes requested outranks pending, which outranks approved: one objection or one missing reviewer
// keeps the pull request from counting as approved.
export const deriveReviewStatus = (pendingRequestCount: number, reviewStates: OpinionatedReviewState[]): ReviewStatus | null => {
  if (reviewStates.includes('CHANGES_REQUESTED')) return 'CHANGES_REQUESTED';
  if (pendingRequestCount > 0) return 'PENDING';
  if (reviewStates.includes('APPROVED')) return 'APPROVED';
  return null;
};
