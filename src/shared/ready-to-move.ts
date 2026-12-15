import { canonicalStatusName, isStatusBefore, normalizeStatus } from './jira-statuses.ts';
import type { PullRequestCounts } from './pull-request-counts.ts';
import type { GithubItem, JiraItem } from './types.ts';

const REVIEW_STATUS = 'Code Review';
const MERGE_STATUS = 'Waiting to Merge';
const TESTING_STATUS = 'Ready for Test';
// A returned issue already has its merged pull request, so it would always look finished.
const RETURNED_STATUS = normalizeStatus('Test NOK');

type PullRequestReadiness = Pick<GithubItem, 'isDraft' | 'reviewStatus' | 'hasConflicts' | 'checkState'>;

const hasPassingChecksAndNoConflicts = (pullRequest: PullRequestReadiness): boolean =>
  !pullRequest.hasConflicts && pullRequest.checkState === 'SUCCESS';

export const isApprovedAndUnblocked = (pullRequest: PullRequestReadiness): boolean =>
  !pullRequest.isDraft && pullRequest.reviewStatus === 'APPROVED' && hasPassingChecksAndNoConflicts(pullRequest);

// A pull request of mine that nothing blocks: the next move is to merge it, to ask for a reviewer first, or to take it out of draft.
export const pullRequestReadyReason = (pullRequest: GithubItem): string | null => {
  if (!hasPassingChecksAndNoConflicts(pullRequest)) return null;
  if (pullRequest.isDraft) return 'The checks passed on this draft - mark it ready for review?';
  if (pullRequest.reviewStatus === 'APPROVED') return 'Approved and the checks passed - ready to merge';
  if (pullRequest.reviewStatus === null) return 'The checks passed and nobody is asked to review - add a reviewer or merge';
  return null;
};

// Pull requests are linked by the key in their title, so this is a hint, not a fact.
export const issueReadyReason = (issue: JiraItem, counts: PullRequestCounts | undefined): string | null => {
  if (!counts || normalizeStatus(issue.status) === RETURNED_STATUS) return null;
  const status = canonicalStatusName(issue.status);
  const isInReview = normalizeStatus(issue.status) === normalizeStatus(REVIEW_STATUS);
  if (counts.open > 0 && isStatusBefore(issue.status, REVIEW_STATUS)) {
    return `A pull request is open but the issue is still ${status} - move it to ${REVIEW_STATUS}?`;
  }
  if (isInReview && counts.open > 0 && counts.draft === 0 && counts.approved === counts.open) {
    return `Every open pull request is approved and passing - move it to ${MERGE_STATUS}?`;
  }
  if (isInReview && counts.open + counts.draft + counts.merged === 0) {
    return `The issue is in ${status} but no pull request has its key in the title - open one?`;
  }
  const isEveryPullRequestMerged = counts.merged > 0 && counts.open === 0 && counts.draft === 0;
  if (isEveryPullRequestMerged && isStatusBefore(issue.status, TESTING_STATUS)) {
    return `Every pull request is merged but the issue is still ${status} - move it to ${TESTING_STATUS}?`;
  }
  return null;
};
