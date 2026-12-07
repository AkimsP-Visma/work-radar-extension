import { mapPullRequestNodes, type PullRequestNode } from './github-mapper.ts';
import { countPullRequests, type PullRequestCounts, type PullRequestStateNode } from './pull-request-counts.ts';
import type { GithubItem } from './types.ts';

const GRAPHQL_URL = 'https://api.github.com/graphql';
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
    reviewDecision
    author { login }
    repository { nameWithOwner }
    labels(first: 10) { nodes { name color } }
    commits(last: 1) { nodes { commit { statusCheckRollup { state } } } }
  }
  query($reviewRequestedSearch: String!, $authoredSearch: String!) {
    reviewRequested: search(query: $reviewRequestedSearch, type: ISSUE, first: ${SEARCH_RESULT_LIMIT}) {
      nodes { ...PullRequestFields }
    }
    authored: search(query: $authoredSearch, type: ISSUE, first: ${SEARCH_RESULT_LIMIT}) {
      nodes { ...PullRequestFields }
    }
  }
`;

export interface GithubClient {
  fetchPullRequests(): Promise<{ reviewRequested: GithubItem[]; authored: GithubItem[] }>;
  fetchPullRequestCounts(issueKeys: string[]): Promise<Record<string, PullRequestCounts>>;
  verifyAccount(): Promise<string>;
}

// Aliased searches in one query count as one point of rate limit, so a chunk costs the same as a single search.
const KEYS_PER_REQUEST = 25;
const PULL_REQUESTS_PER_KEY = 30;

const countsQuery = (keyCount: number): string => {
  const variables = Array.from({ length: keyCount }, (_, index) => `$key${index}: String!`).join(', ');
  const searches = Array.from(
    { length: keyCount },
    (_, index) =>
      `key${index}: search(query: $key${index}, type: ISSUE, first: ${PULL_REQUESTS_PER_KEY}) { nodes { ... on PullRequest { state isDraft } } }`,
  ).join(' ');
  return `query(${variables}) { ${searches} }`;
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
        },
      }),
    });
    const data = await readGraphqlData<Record<'reviewRequested' | 'authored', { nodes: PullRequestNode[] }>>(response);
    return {
      reviewRequested: mapPullRequestNodes(data.reviewRequested.nodes),
      authored: mapPullRequestNodes(data.authored.nodes),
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

  const verifyAccount = async (): Promise<string> => {
    const response = await fetchFn(GRAPHQL_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: VIEWER_QUERY }),
    });
    return (await readGraphqlData<{ viewer: { login: string } }>(response)).viewer.login;
  };

  return { fetchPullRequests, fetchPullRequestCounts, verifyAccount };
};
