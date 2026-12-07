import { createGithubClient, type GithubClient } from './github-client.ts';
import { createJiraClient, type JiraClient } from './jira-client.ts';
import type { Settings, TokenPresence, Tokens } from './types.ts';

export const JIRA_BASE_URL = 'https://vismahorizon.atlassian.net';

export const presenceOf = (tokens: Tokens): TokenPresence => ({
  github: tokens.github.trim() !== '',
  jira: tokens.jira.trim() !== '',
});

export const hasGithubCredentials = (presence: TokenPresence): boolean => presence.github;

export const hasJiraCredentials = (settings: Pick<Settings, 'jiraEmail'>, presence: TokenPresence): boolean =>
  settings.jiraEmail.trim() !== '' && presence.jira;

export const createClients = (
  settings: Pick<Settings, 'jiraEmail'>,
  tokens: Tokens,
): { githubClient: GithubClient | null; jiraClient: JiraClient | null } => {
  const presence = presenceOf(tokens);
  return {
    githubClient: hasGithubCredentials(presence) ? createGithubClient({ token: tokens.github.trim() }) : null,
    jiraClient: hasJiraCredentials(settings, presence)
      ? createJiraClient({
          baseUrl: JIRA_BASE_URL,
          email: settings.jiraEmail.trim(),
          token: tokens.jira.trim(),
        })
      : null,
  };
};
