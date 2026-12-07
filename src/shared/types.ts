import type { PullRequestCounts } from './pull-request-counts.ts';

export type ReviewDecision = 'APPROVED' | 'CHANGES_REQUESTED' | 'REVIEW_REQUIRED';
export type CheckState = 'SUCCESS' | 'FAILURE' | 'PENDING' | 'ERROR' | 'EXPECTED';

export interface Label {
  name: string;
  color: string | null;
}

export interface GithubItem {
  source: 'github';
  id: string;
  title: string;
  url: string;
  repository: string;
  number: number;
  labels: Label[];
  isDraft: boolean;
  reviewDecision: ReviewDecision | null;
  checkState: CheckState | null;
  author: string;
  createdAt: string;
  updatedAt: string;
}

export interface JiraItem {
  source: 'jira';
  id: string;
  key: string;
  title: string;
  url: string;
  status: string;
  statusCategory: string;
  priority: string | null;
  issueType: string;
  labels: Label[];
  updatedAt: string;
}

export type WorkItem = GithubItem | JiraItem;

export type SourceName = 'github' | 'jira';

export type SectionKey = 'reviewRequested' | 'authored' | 'jiraAssigned' | 'jiraFilter';
export type Sections = Record<SectionKey, WorkItem[]>;

export interface Snapshot {
  sections: Sections;
  errors: Partial<Record<SourceName, string>>;
  // Pull requests that mention each Jira issue key; empty when they could not be counted.
  pullRequestCounts: Record<string, PullRequestCounts>;
  refreshedAt: string;
}

export interface Settings {
  jiraEmail: string;
  jiraFilterJql: string;
}

export type TokenName = 'github' | 'jira';
export type Tokens = Record<TokenName, string>;
export type TokenPresence = Record<TokenName, boolean>;
