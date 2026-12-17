import type { CalendarClient } from './calendar-client.ts';
import { loadCalendar } from './calendar-source.ts';
import type { GithubClient } from './github-client.ts';
import type { JiraClient } from './jira-client.ts';
import type { PullRequestCounts } from './pull-request-counts.ts';
import { SECTION_DEFINITIONS } from './sections.ts';
import type { Sections, Settings, Snapshot, SourceName, WorkflowStatus } from './types.ts';
import type { WorkflowRef } from './workflow-ref.ts';
import { waitingItems } from './waiting.ts';

const JIRA_ASSIGNED_JQL = 'assignee = currentUser() AND statusCategory != Done ORDER BY updated DESC';

const EMPTY_SECTIONS = Object.fromEntries(
  SECTION_DEFINITIONS.map(({ key }) => [key, []]),
) as unknown as Sections;

interface SourceResult {
  sections: Partial<Sections>;
  errors: Partial<Record<SourceName, string>>;
}

const loadGithubSections = (githubClient: GithubClient): Promise<Partial<Sections>> =>
  githubClient.fetchPullRequests();

const loadJiraSections = async (jiraClient: JiraClient, filterJql: string): Promise<Partial<Sections>> => {
  const [jiraAssigned, jiraFilter] = await Promise.all([
    jiraClient.searchIssues(JIRA_ASSIGNED_JQL),
    filterJql ? jiraClient.searchIssues(filterJql) : [],
  ]);
  return { jiraAssigned, jiraFilter };
};

const loadSource = async <Client>(
  sourceName: SourceName,
  client: Client | null,
  load: (client: Client) => Promise<Partial<Sections>>,
): Promise<SourceResult> => {
  if (!client) return { sections: {}, errors: {} };
  try {
    return { sections: await load(client), errors: {} };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { sections: {}, errors: { [sourceName]: message } };
  }
};

const uniqueJiraKeys = (sections: Partial<Sections>): string[] => {
  const issues = [...(sections.jiraAssigned ?? []), ...(sections.jiraFilter ?? [])];
  return [...new Set(issues.flatMap((item) => (item.source === 'jira' ? [item.key] : [])))];
};

// Counts are a nice-to-have, so a failure is logged and never costs the user the rest of the snapshot.
const loadPullRequestCounts = async (
  githubClient: GithubClient | null,
  jiraSections: Partial<Sections>,
): Promise<Record<string, PullRequestCounts>> => {
  if (!githubClient) return {};
  try {
    return await githubClient.fetchPullRequestCounts(uniqueJiraKeys(jiraSections));
  } catch (error) {
    console.error('Work Radar: counting pull requests per Jira issue failed:', error);
    return {};
  }
};

// A workflow that cannot be read is shown as a failed row, so it never costs the pull requests or the other workflows.
// One after another, like the counts, to stay clear of GitHub's secondary rate limit.
const loadWorkflowStatuses = async (
  githubClient: GithubClient | null,
  refs: WorkflowRef[],
): Promise<WorkflowStatus[]> => {
  if (!githubClient) return [];
  const statuses: WorkflowStatus[] = [];
  for (const ref of refs) {
    try {
      statuses.push(await githubClient.fetchWorkflowStatus(ref));
    } catch (error) {
      console.error(`Work Radar: reading workflow ${ref.owner}/${ref.repo}/${ref.file} failed:`, error);
      statuses.push({ ref, failure: error instanceof Error ? error.message : String(error) });
    }
  }
  return statuses;
};

export interface RefreshInput {
  settings: Pick<Settings, 'jiraFilterJql' | 'jiraEmail' | 'isCalendarEnabled'>;
  githubClient: GithubClient | null;
  jiraClient: JiraClient | null;
  // Null while the calendar is turned off.
  calendarClient?: CalendarClient | null;
  workflowRefs?: WorkflowRef[];
  now?: Date;
}

export const refreshRadar = async ({
  settings,
  githubClient,
  jiraClient,
  calendarClient = null,
  workflowRefs = [],
  now = new Date(),
}: RefreshInput): Promise<Snapshot> => {
  const [github, jira, calendar] = await Promise.all([
    loadSource('github', githubClient, loadGithubSections),
    loadSource('jira', jiraClient, (client) => loadJiraSections(client, settings.jiraFilterJql)),
    loadCalendar(settings, calendarClient, now),
  ]);

  const pullRequestCounts = await loadPullRequestCounts(githubClient, jira.sections);
  const workflows = await loadWorkflowStatuses(githubClient, workflowRefs);

  return {
    sections: { ...EMPTY_SECTIONS, ...github.sections, ...jira.sections },
    errors: { ...github.errors, ...jira.errors },
    pullRequestCounts,
    workflows,
    ...(calendar && { calendar }),
    refreshedAt: now.toISOString(),
  };
};

export const countBadge = (snapshot: Snapshot): number => waitingItems(snapshot).length;

const FAILURE_BADGE_TEXT = '!';

// Both sources feed the badge, so a failure of either makes the count untrustworthy.
export const badgeText = (snapshot: Snapshot): string => {
  if (snapshot.errors.github || snapshot.errors.jira) return FAILURE_BADGE_TEXT;
  const count = countBadge(snapshot);
  return count > 0 ? String(count) : '';
};
