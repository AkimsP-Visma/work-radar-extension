import { mapJiraIssues, type JiraIssuePayload } from './jira-mapper.ts';
import type { JiraItem } from './types.ts';
import { withoutTrailingSlash } from './url.ts';

const SEARCH_PATH = '/rest/api/2/search/jql';
const SEARCH_FIELDS = 'summary,status,priority,issuetype,labels,updated';
const MAXIMUM_ISSUES = 100;
const CURRENT_USER_PATH = '/rest/api/2/myself';
const FIELDS_PATH = '/rest/api/2/field';
const FLAGGED_FIELD_NAME = 'flagged';

// The browser would add the user's Jira sign-in cookies, and Jira then lets a request through even when its
// API token is wrong. Without cookies, only the token can authenticate.
const TOKEN_ONLY = { redirect: 'manual', credentials: 'omit' } as const;

export interface JiraCredentials {
  baseUrl: string;
  email: string;
  token: string;
  fetchFn?: typeof fetch;
}

export interface JiraTransition {
  id: string;
  targetStatus: string;
}

export interface JiraClient {
  searchIssues(jql: string): Promise<JiraItem[]>;
  getTransitions(issueKey: string): Promise<JiraTransition[]>;
  transitionIssue(issueKey: string, transitionId: string): Promise<void>;
  verifyAccount(): Promise<string>;
}

interface TransitionPayload {
  id: string;
  name: string;
  to?: { name: string };
}

interface RefusalPayload {
  errorMessages?: string[];
  errors?: Record<string, string>;
}

const isRedirect = (response: Response): boolean =>
  response.type === 'opaqueredirect' || (response.status >= 300 && response.status < 400);

const readJson = async <T>(response: Response): Promise<T> => {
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

const refusalReason = async (response: Response): Promise<string> => {
  const refusal: RefusalPayload = await response.json().catch(() => ({}));
  return [...(refusal.errorMessages ?? []), ...Object.values(refusal.errors ?? {})].join(' ');
};

export const createJiraClient = ({ baseUrl, email, token, fetchFn = fetch }: JiraCredentials): JiraClient => {
  const authorization = `Basic ${btoa(`${email}:${token}`)}`;

  // The Flagged field has a different id on every Jira site, so it is found by name, once per client.
  const findFlaggedFieldId = async (): Promise<string | null> => {
    const response = await fetchFn(`${withoutTrailingSlash(baseUrl)}${FIELDS_PATH}`, {
      method: 'GET',
      ...TOKEN_ONLY,
      headers: { Authorization: authorization, Accept: 'application/json' },
    });
    const fields = await readJson<{ id: string; name: string }[]>(response);
    return fields.find((field) => field.name.toLowerCase() === FLAGGED_FIELD_NAME)?.id ?? null;
  };

  let flaggedFieldIdLookup: Promise<string | null> | undefined;
  // A failed lookup only hides the flag: the issues themselves must still load.
  const getFlaggedFieldId = (): Promise<string | null> => {
    flaggedFieldIdLookup ??= findFlaggedFieldId().catch((error: unknown) => {
      console.warn('Work Radar could not look up the Jira Flagged field; flags are not shown.', error);
      return null;
    });
    return flaggedFieldIdLookup;
  };

  const searchIssues = async (jql: string): Promise<JiraItem[]> => {
    const flaggedFieldId = await getFlaggedFieldId();
    const fields = flaggedFieldId ? `${SEARCH_FIELDS},${flaggedFieldId}` : SEARCH_FIELDS;
    const query = new URLSearchParams({ jql, fields, maxResults: String(MAXIMUM_ISSUES) });
    const response = await fetchFn(`${withoutTrailingSlash(baseUrl)}${SEARCH_PATH}?${query}`, {
      method: 'GET',
      ...TOKEN_ONLY,
      headers: { Authorization: authorization, Accept: 'application/json' },
    });
    const body = await readJson<{ issues: JiraIssuePayload[] }>(response);
    return mapJiraIssues(body.issues, baseUrl, flaggedFieldId);
  };

  const transitionsUrl = (issueKey: string): string =>
    `${withoutTrailingSlash(baseUrl)}/rest/api/2/issue/${encodeURIComponent(issueKey)}/transitions`;

  const getTransitions = async (issueKey: string): Promise<JiraTransition[]> => {
    const response = await fetchFn(transitionsUrl(issueKey), {
      method: 'GET',
      ...TOKEN_ONLY,
      headers: { Authorization: authorization, Accept: 'application/json' },
    });
    const body = await readJson<{ transitions: TransitionPayload[] }>(response);
    return body.transitions.map(({ id, name, to }) => ({ id, targetStatus: to?.name ?? name }));
  };

  // The no-check token header is needed: Jira Cloud rejects browser-origin POSTs without it (XSRF check).
  const transitionIssue = async (issueKey: string, transitionId: string): Promise<void> => {
    const response = await fetchFn(transitionsUrl(issueKey), {
      method: 'POST',
      ...TOKEN_ONLY,
      headers: {
        Authorization: authorization,
        'Content-Type': 'application/json',
        'X-Atlassian-Token': 'no-check',
      },
      body: JSON.stringify({ transition: { id: transitionId } }),
    });
    if (isRedirect(response)) throw new Error('Jira redirected the request: check the base url and that the API token is valid.');
    if (response.ok) return;
    const reason = await refusalReason(response);
    throw new Error(`Jira refused the move (${response.status})${reason ? `: ${reason}` : '.'}`);
  };

  const verifyAccount = async (): Promise<string> => {
    const response = await fetchFn(`${withoutTrailingSlash(baseUrl)}${CURRENT_USER_PATH}`, {
      method: 'GET',
      ...TOKEN_ONLY,
      headers: { Authorization: authorization, Accept: 'application/json' },
    });
    const account = await readJson<{ accountId?: string; displayName?: string }>(response);
    if (!account.accountId) throw new Error('Jira did not recognise the credentials.');
    return account.displayName ?? account.accountId;
  };

  return { searchIssues, getTransitions, transitionIssue, verifyAccount };
};
