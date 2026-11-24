import { mapPullRequestNodes, type PullRequestNode } from './github-mapper.ts';
import type { GithubItem } from './types.ts';

const GRAPHQL_URL = 'https://api.github.com/graphql';
const SEARCH_RESULT_LIMIT = 50;
const OPEN_PULL_REQUESTS = 'is:pr is:open archived:false';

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
}

interface GraphqlBody {
  data: Record<'reviewRequested' | 'authored', { nodes: PullRequestNode[] }>;
  errors?: { message: string }[];
}

const readGraphqlData = async (response: Response): Promise<GraphqlBody['data']> => {
  if (!response.ok) {
    throw new Error(`GitHub rejected the request (${response.status}).`);
  }
  const body: GraphqlBody = await response.json();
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
    const data = await readGraphqlData(response);
    return {
      reviewRequested: mapPullRequestNodes(data.reviewRequested.nodes),
      authored: mapPullRequestNodes(data.authored.nodes),
    };
  };

  return { fetchPullRequests };
};
