import { readPullRequestReadiness, type PullRequestReadinessNode } from './github-mapper.ts';
import { isApprovedAndUnblocked } from './ready-to-move.ts';

export interface PullRequestCounts {
  open: number;
  draft: number;
  merged: number;
  // Of the open ones: approved, checks passed and no merge conflicts.
  approved: number;
}

export interface PullRequestStateNode extends PullRequestReadinessNode {
  state?: 'OPEN' | 'MERGED' | 'CLOSED';
  isDraft?: boolean;
}

// Closed-unmerged pull requests are left out on purpose.
export const countPullRequests = (nodes: PullRequestStateNode[]): PullRequestCounts => {
  const counts: PullRequestCounts = { open: 0, draft: 0, merged: 0, approved: 0 };
  for (const node of nodes) {
    if (node.state === 'MERGED') counts.merged += 1;
    else if (node.state === 'OPEN' && node.isDraft) counts.draft += 1;
    else if (node.state === 'OPEN') {
      counts.open += 1;
      if (isApprovedAndUnblocked({ isDraft: false, ...readPullRequestReadiness(node) })) counts.approved += 1;
    }
  }
  return counts;
};

export type PullRequestState = 'open' | 'draft' | 'merged';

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
