import type { PullRequestCounts } from './pull-request-counts.ts';
import type { WorkflowRef } from './workflow-ref.ts';
import type { WorkflowState } from './workflow-state.ts';

export type ReviewStatus = 'APPROVED' | 'CHANGES_REQUESTED' | 'PENDING';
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
  // Null when nobody has reviewed the pull request and nobody is asked to.
  reviewStatus: ReviewStatus | null;
  hasConflicts: boolean;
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
  isFlagged: boolean;
  updatedAt: string;
}

export type WorkItem = GithubItem | JiraItem;

export type SourceName = 'github' | 'jira';

export type SectionKey = 'reviewRequested' | 'authored' | 'assigned' | 'jiraAssigned' | 'jiraFilter';
export type Sections = Record<SectionKey, WorkItem[]>;

// The latest run of a watched workflow on its repository's default branch.
export interface WorkflowRunStatus {
  ref: WorkflowRef;
  name: string;
  state: WorkflowState;
  // The page listing the workflow's runs, and its latest run (none when it has never run).
  url: string;
  runUrl: string | null;
  // When the run started while it is queued or running, when it ended otherwise; none without a run.
  eventAt: string | null;
}

export interface WorkflowFailure {
  ref: WorkflowRef;
  failure: string;
}

export type WorkflowStatus = WorkflowRunStatus | WorkflowFailure;

export type MeetingResponse = 'accepted' | 'notAnswered' | 'tentative' | 'declined';

export interface MeetingOrganizer {
  name: string | null;
  email: string;
}

// One occurrence of a timed meeting on the day of the snapshot.
export interface Meeting {
  // The occurrence id that Google Calendar answers are addressed to.
  id: string;
  title: string;
  start: string;
  end: string;
  timeZone: string;
  room: string | null;
  meetUrl: string | null;
  organizer: MeetingOrganizer | null;
  // As Google stores it: HTML.
  description: string;
  response: MeetingResponse;
  eventUrl: string;
  canAnswer: boolean;
}

export type CalendarState = { meetings: Meeting[]; failure: null } | { meetings: []; failure: string };

export interface Snapshot {
  sections: Sections;
  errors: Partial<Record<SourceName, string>>;
  // Pull requests that mention each Jira issue key; empty when they could not be counted.
  pullRequestCounts: Record<string, PullRequestCounts>;
  workflows: WorkflowStatus[];
  // Absent while the calendar is turned off. Kept apart from errors, so it never touches the badge.
  calendar?: CalendarState;
  refreshedAt: string;
}

export interface Settings {
  jiraEmail: string;
  jiraFilterJql: string;
  isCalendarEnabled: boolean;
}

export type TokenName = 'github' | 'jira';
export type Tokens = Record<TokenName, string>;
export type TokenPresence = Record<TokenName, boolean>;
