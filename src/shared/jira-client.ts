import { mapJiraIssues, type JiraIssuePayload } from './jira-mapper.ts';
import type { JiraItem } from './types.ts';
import { withoutTrailingSlash } from './url.ts';

const SEARCH_PATH = '/rest/api/2/search/jql';
const SEARCH_FIELDS = 'summary,status,priority,issuetype,labels,updated';
const MAXIMUM_ISSUES = 100;

export interface JiraCredentials {
  baseUrl: string;
  email: string;
  token: string;
  fetchFn?: typeof fetch;
}

export interface JiraClient {
  searchIssues(jql: string): Promise<JiraItem[]>;
}

const isRedirect = (response: Response): boolean =>
  response.type === 'opaqueredirect' || (response.status >= 300 && response.status < 400);

const readJson = async (response: Response): Promise<{ issues: JiraIssuePayload[] }> => {
  if (isRedirect(response)) {
    throw new Error('Jira redirected the request: check the base url and that the API token is valid.');
  }
  if (!response.ok) {
    throw new Error(`Jira rejected the request (${response.status}).`);
  }
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Jira answered with a page that is not JSON: check the base url.');
  }
  return response.json();
};

export const createJiraClient = ({ baseUrl, email, token, fetchFn = fetch }: JiraCredentials): JiraClient => {
  const authorization = `Basic ${btoa(`${email}:${token}`)}`;

  const searchIssues = async (jql: string): Promise<JiraItem[]> => {
    const query = new URLSearchParams({ jql, fields: SEARCH_FIELDS, maxResults: String(MAXIMUM_ISSUES) });
    const response = await fetchFn(`${withoutTrailingSlash(baseUrl)}${SEARCH_PATH}?${query}`, {
      method: 'GET',
      redirect: 'manual',
      headers: { Authorization: authorization, Accept: 'application/json' },
    });
    const body = await readJson(response);
    return mapJiraIssues(body.issues, baseUrl);
  };

  return { searchIssues };
};
