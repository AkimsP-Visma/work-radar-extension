import { hasGithubCredentials, hasJiraCredentials } from './clients.ts';
import type { Settings, SourceName, TokenPresence } from './types.ts';

const GITHUB_TOKEN_PAGE = 'https://github.com/settings/tokens/new';
const GITHUB_TOKEN_SCOPE = 'repo';
const GITHUB_TOKEN_DESCRIPTION = 'Work Radar';
export const JIRA_TOKEN_URL = 'https://id.atlassian.com/manage-profile/security/api-tokens';

export interface MissingSetup {
  source: SourceName;
  message: string;
  tokenUrl: string;
}

export const githubTokenUrl = (): string => {
  const url = new URL(GITHUB_TOKEN_PAGE);
  url.searchParams.set('scopes', GITHUB_TOKEN_SCOPE);
  url.searchParams.set('description', GITHUB_TOKEN_DESCRIPTION);
  return url.toString();
};

export const findMissingSetups = (
  settings: Pick<Settings, 'jiraEmail'>,
  presence: TokenPresence,
): MissingSetup[] => {
  const missing: MissingSetup[] = [];
  if (!hasGithubCredentials(presence)) {
    missing.push({
      source: 'github',
      message: 'GitHub token is not set up, so pull requests are not shown.',
      tokenUrl: githubTokenUrl(),
    });
  }
  if (!hasJiraCredentials(settings, presence)) {
    missing.push({
      source: 'jira',
      message: 'Jira email and API token are not set up, so Jira issues are not shown.',
      tokenUrl: JIRA_TOKEN_URL,
    });
  }
  return missing;
};
