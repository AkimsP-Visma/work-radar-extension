import { mapPullRequestNodes, type PullRequestNode } from './github-mapper.ts';
import { countPullRequests, type PullRequestCounts, type PullRequestStateNode } from './pull-request-counts.ts';
import type { GithubItem, WorkflowRunStatus } from './types.ts';
import { workflowRunsUrl, type WorkflowRef } from './workflow-ref.ts';
import { workflowStateOf } from './workflow-state.ts';

const GRAPHQL_URL = 'https://api.github.com/graphql';
const REST_URL = 'https://api.github.com';
const REST_API_VERSION = '2022-11-28';
const SEARCH_RESULT_LIMIT = 50;
const OPEN_PULL_REQUESTS = 'is:pr is:open archived:false';
const VIEWER_QUERY = 'query { viewer { login } }';

const PULL_REQUEST_QUERY = `
  fragment PullRequestFields on PullRequest {
    __typename
    title
    url
    number
    isDraft
    createdAt
    updatedAt
    mergeable
    reviewRequests { totalCount }
    latestOpinionatedReviews(first: 50) { nodes { state } }
    author { login }
    repository { nameWithOwner }
    labels(first: 10) { nodes { name color } }
    commits(last: 1) { nodes { commit { statusCheckRollup { state } } } }
  }
  query($reviewRequestedSearch: String!, $authoredSearch: String!, $assignedSearch: String!) {
    reviewRequested: search(query: $reviewRequestedSearch, type: ISSUE, first: ${SEARCH_RESULT_LIMIT}) {
      nodes { ...PullRequestFields }
    }
    authored: search(query: $authoredSearch, type: ISSUE, first: ${SEARCH_RESULT_LIMIT}) {
      nodes { ...PullRequestFields }
    }
    assigned: search(query: $assignedSearch, type: ISSUE, first: ${SEARCH_RESULT_LIMIT}) {
      nodes { ...PullRequestFields }
    }
  }
`;

export interface GithubClient {
  fetchPullRequests(): Promise<{ reviewRequested: GithubItem[]; authored: GithubItem[]; assigned: GithubItem[] }>;
  fetchPullRequestCounts(issueKeys: string[]): Promise<Record<string, PullRequestCounts>>;
  fetchWorkflowStatus(ref: WorkflowRef): Promise<WorkflowRunStatus>;
  verifyAccount(): Promise<string>;
}

// Aliased searches in one query count as one point of rate limit, so a chunk costs the same as a single search.
const KEYS_PER_REQUEST = 25;
const PULL_REQUESTS_PER_KEY = 30;

// Review and check state of each linked pull request, so an issue can be judged by how far they are.
const COUNTED_PULL_REQUEST_FRAGMENT = `
  fragment CountedPullRequestFields on PullRequest {
    state
    isDraft
    mergeable
    reviewRequests { totalCount }
    latestOpinionatedReviews(first: 20) { nodes { state } }
    commits(last: 1) { nodes { commit { statusCheckRollup { state } } } }
  }
`;

const countsQuery = (keyCount: number): string => {
  const variables = Array.from({ length: keyCount }, (_, index) => `$key${index}: String!`).join(', ');
  const searches = Array.from(
    { length: keyCount },
    (_, index) =>
      `key${index}: search(query: $key${index}, type: ISSUE, first: ${PULL_REQUESTS_PER_KEY}) { nodes { ... on PullRequest { ...CountedPullRequestFields } } }`,
  ).join(' ');
  return `${COUNTED_PULL_REQUEST_FRAGMENT} query(${variables}) { ${searches} }`;
};

const chunk = <T>(values: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(values.length / size) }, (_, index) => values.slice(index * size, (index + 1) * size));

interface GraphqlBody<Data> {
  data: Data;
  errors?: { message: string }[];
}

const readGraphqlData = async <Data>(response: Response): Promise<Data> => {
  if (!response.ok) {
    throw new Error(`GitHub rejected the request (${response.status}).`);
  }
  const body: GraphqlBody<Data> = await response.json();
  if (body.errors?.length) {
    throw new Error(body.errors.map((error) => error.message).join('; '));
  }
  return body.data;
};

interface WorkflowResponse {
  name: string;
}

interface WorkflowRunsResponse {
  workflow_runs: {
    status: string;
    conclusion: string | null;
    html_url: string;
    created_at: string;
    run_started_at: string | null;
    updated_at: string;
  }[];
}

const NOT_ACCESSIBLE_STATUSES = [403, 404];

export const createGithubClient = ({
  token,
  fetchFn = fetch,
}: {
  token: string;
  fetchFn?: typeof fetch;
}): GithubClient => {
  const fetchPullRequests = async () => {
    const response = await fetchFn(GRAPHQL_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: PULL_REQUEST_QUERY,
        variables: {
          reviewRequestedSearch: `${OPEN_PULL_REQUESTS} review-requested:@me`,
          authoredSearch: `${OPEN_PULL_REQUESTS} author:@me`,
          assignedSearch: `${OPEN_PULL_REQUESTS} assignee:@me`,
        },
      }),
    });
    const data = await readGraphqlData<Record<'reviewRequested' | 'authored' | 'assigned', { nodes: PullRequestNode[] }>>(response);
    return {
      reviewRequested: mapPullRequestNodes(data.reviewRequested.nodes),
      authored: mapPullRequestNodes(data.authored.nodes),
      assigned: mapPullRequestNodes(data.assigned.nodes),
    };
  };

  const fetchCountsChunk = async (issueKeys: string[]): Promise<Record<string, PullRequestCounts>> => {
    const variables = Object.fromEntries(issueKeys.map((issueKey, index) => [`key${index}`, `"${issueKey}" in:title is:pr`]));
    const response = await fetchFn(GRAPHQL_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: countsQuery(issueKeys.length), variables }),
    });
    const data = await readGraphqlData<Record<string, { nodes: PullRequestStateNode[] }>>(response);
    return Object.fromEntries(issueKeys.map((issueKey, index) => [issueKey, countPullRequests(data[`key${index}`].nodes)]));
  };

  // One chunk after another: a burst of parallel searches risks GitHub's secondary rate limit.
  const fetchPullRequestCounts = async (issueKeys: string[]): Promise<Record<string, PullRequestCounts>> => {
    const counts: Record<string, PullRequestCounts> = {};
    for (const keys of chunk(issueKeys, KEYS_PER_REQUEST)) Object.assign(counts, await fetchCountsChunk(keys));
    return counts;
  };

  // Actions has no GraphQL surface for a workflow's runs, so these calls use the REST API.
  const getRest = async <Body>(path: string): Promise<Body> => {
    const response = await fetchFn(`${REST_URL}${path}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': REST_API_VERSION,
      },
    });
    if (NOT_ACCESSIBLE_STATUSES.includes(response.status)) {
      throw new Error(
        `GitHub could not show this workflow (${response.status}). Check the address and that the token has Actions: read on the repository.`,
      );
    }
    if (!response.ok) throw new Error(`GitHub rejected the request (${response.status}).`);
    return response.json();
  };

  const fetchWorkflowStatus = async (ref: WorkflowRef): Promise<WorkflowRunStatus> => {
    const repositoryPath = `/repos/${encodeURIComponent(ref.owner)}/${encodeURIComponent(ref.repo)}`;
    const workflowPath = `${repositoryPath}/actions/workflows/${encodeURIComponent(ref.file)}`;
    const [workflow, repository] = await Promise.all([
      getRest<WorkflowResponse>(workflowPath),
      getRest<{ default_branch: string }>(repositoryPath),
    ]);
    const query = `per_page=1&exclude_pull_requests=true&branch=${encodeURIComponent(repository.default_branch)}`;
    const [latestRun] = (await getRest<WorkflowRunsResponse>(`${workflowPath}/runs?${query}`)).workflow_runs;
    if (!latestRun) return { ref, name: workflow.name, state: 'none', url: workflowRunsUrl(ref), runUrl: null, eventAt: null };
    const state = workflowStateOf(latestRun.status, latestRun.conclusion);
    const isUnfinished = state === 'running' || state === 'queued';
    return {
      ref,
      name: workflow.name,
      state,
      url: workflowRunsUrl(ref),
      runUrl: latestRun.html_url,
      eventAt: isUnfinished ? (latestRun.run_started_at ?? latestRun.created_at) : latestRun.updated_at,
    };
  };

  const verifyAccount = async (): Promise<string> => {
    const response = await fetchFn(GRAPHQL_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: VIEWER_QUERY }),
    });
    return (await readGraphqlData<{ viewer: { login: string } }>(response)).viewer.login;
  };

  return { fetchPullRequests, fetchPullRequestCounts, fetchWorkflowStatus, verifyAccount };
};
