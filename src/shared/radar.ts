import type { GithubClient } from './github-client.ts';
import type { JiraClient } from './jira-client.ts';
import { SECTION_DEFINITIONS } from './sections.ts';
import type { Sections, Settings, Snapshot, SourceName } from './types.ts';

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

export interface RefreshInput {
  settings: Pick<Settings, 'jiraFilterJql'>;
  githubClient: GithubClient | null;
  jiraClient: JiraClient | null;
  now?: Date;
}

export const refreshRadar = async ({
  settings,
  githubClient,
  jiraClient,
  now = new Date(),
}: RefreshInput): Promise<Snapshot> => {
  const [github, jira] = await Promise.all([
    loadSource('github', githubClient, loadGithubSections),
    loadSource('jira', jiraClient, (client) => loadJiraSections(client, settings.jiraFilterJql)),
  ]);

  return {
    sections: { ...EMPTY_SECTIONS, ...github.sections, ...jira.sections },
    errors: { ...github.errors, ...jira.errors },
    refreshedAt: now.toISOString(),
  };
};

// Only what waits on me counts: pull requests where my review is requested.
export const countBadge = (snapshot: Snapshot): number => snapshot.sections.reviewRequested.length;

const FAILURE_BADGE_TEXT = '!';

export const badgeText = (snapshot: Snapshot): string => {
  const count = countBadge(snapshot);
  if (count > 0) return String(count);
  return snapshot.errors.github ? FAILURE_BADGE_TEXT : '';
};
