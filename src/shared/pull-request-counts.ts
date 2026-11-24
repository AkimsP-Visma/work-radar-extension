export interface PullRequestCounts {
  open: number;
  draft: number;
  merged: number;
}

export interface PullRequestStateNode {
  state?: 'OPEN' | 'MERGED' | 'CLOSED';
  isDraft?: boolean;
}

// Closed-unmerged pull requests are left out on purpose.
export const countPullRequests = (nodes: PullRequestStateNode[]): PullRequestCounts => {
  const counts: PullRequestCounts = { open: 0, draft: 0, merged: 0 };
  for (const { state, isDraft } of nodes) {
    if (state === 'MERGED') counts.merged += 1;
    else if (state === 'OPEN') counts[isDraft ? 'draft' : 'open'] += 1;
  }
  return counts;
};

export type PullRequestState = keyof PullRequestCounts;

export interface PullRequestSummaryPart {
  state: PullRequestState;
  text: string;
}

const SUMMARY_ORDER: PullRequestState[] = ['open', 'draft', 'merged'];

export const summarizePullRequests = (counts: PullRequestCounts | undefined): PullRequestSummaryPart[] =>
  SUMMARY_ORDER.filter((state) => (counts?.[state] ?? 0) > 0).map((state) => ({
    state,
    text: `${counts![state]} ${state} ${counts![state] === 1 ? 'PR' : 'PRs'}`,
  }));
