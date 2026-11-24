import type { CheckState, GithubItem, Label, ReviewDecision } from './types.ts';

const PULL_REQUEST_TYPENAME = 'PullRequest';
const DELETED_ACCOUNT_LOGIN = 'ghost';
const HEX_COLOR_PATTERN = /^[0-9a-f]{6}$/i;

export interface PullRequestNode {
  __typename?: string;
  title: string;
  url: string;
  number: number;
  isDraft: boolean;
  createdAt: string;
  updatedAt: string;
  reviewDecision: ReviewDecision | null;
  author: { login: string } | null;
  repository: { nameWithOwner: string };
  labels: { nodes: { name: string; color: string }[] };
  commits: { nodes: { commit: { statusCheckRollup: { state: CheckState } | null } }[] };
}

const readCheckState = (node: PullRequestNode): CheckState | null =>
  node.commits?.nodes?.[0]?.commit?.statusCheckRollup?.state ?? null;

// The color ends up in an inline style, so only a plain hex value may pass.
const mapLabel = (label: { name: string; color: string }): Label => ({
  name: label.name,
  color: HEX_COLOR_PATTERN.test(label.color) ? `#${label.color.toLowerCase()}` : null,
});

const mapPullRequestNode = (node: PullRequestNode): GithubItem => ({
  source: 'github',
  id: node.url,
  title: node.title,
  url: node.url,
  repository: node.repository.nameWithOwner,
  number: node.number,
  labels: node.labels.nodes.map(mapLabel),
  isDraft: node.isDraft,
  reviewDecision: node.reviewDecision ?? null,
  checkState: readCheckState(node),
  author: node.author?.login ?? DELETED_ACCOUNT_LOGIN,
  createdAt: node.createdAt,
  updatedAt: node.updatedAt,
});

export const mapPullRequestNodes = (nodes: PullRequestNode[]): GithubItem[] =>
  nodes.filter((node) => node.__typename === PULL_REQUEST_TYPENAME).map(mapPullRequestNode);
