import { createGithubClient, type GithubClient } from './github-client.ts';
import { createJiraClient, type JiraClient } from './jira-client.ts';
import type { Settings } from './types.ts';

export const JIRA_BASE_URL = 'https://vismahorizon.atlassian.net';

export const hasGithubCredentials = (settings: Settings): boolean => settings.githubToken.trim() !== '';

export const hasJiraCredentials = (settings: Settings): boolean =>
  settings.jiraEmail.trim() !== '' && settings.jiraToken.trim() !== '';

export const createClients = (
  settings: Settings,
): { githubClient: GithubClient | null; jiraClient: JiraClient | null } => ({
  githubClient: hasGithubCredentials(settings)
    ? createGithubClient({ token: settings.githubToken.trim() })
    : null,
  jiraClient: hasJiraCredentials(settings)
    ? createJiraClient({
        baseUrl: JIRA_BASE_URL,
        email: settings.jiraEmail.trim(),
        token: settings.jiraToken.trim(),
      })
    : null,
});
