import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGithubClient } from '../src/shared/github-client.ts';

const pullRequestNode = (number) => ({
  __typename: 'PullRequest',
  title: `PR ${number}`,
  url: `https://github.com/acme/widgets/pull/${number}`,
  number,
  isDraft: false,
  createdAt: '2026-11-20T10:00:00Z',
  updatedAt: '2026-11-23T08:00:00Z',
  reviewDecision: null,
  author: { login: 'octocat' },
  repository: { nameWithOwner: 'acme/widgets' },
  labels: { nodes: [] },
  commits: { nodes: [] },
});

const graphqlResponse = (data) =>
  new Response(JSON.stringify({ data }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });

const recordingFetch = (response) => {
  const calls = [];
  const fetchFn = async (url, options) => {
    calls.push({ url, options });
    return response;
  };
  return { fetchFn, calls };
};

test('asks GitHub for review requests and authored pull requests in one call', async () => {
  const { fetchFn, calls } = recordingFetch(
    graphqlResponse({
      reviewRequested: { nodes: [pullRequestNode(1)] },
      authored: { nodes: [pullRequestNode(2), pullRequestNode(3)] },
    }),
  );
  const client = createGithubClient({ token: 'ghp_secret', fetchFn });

  const result = await client.fetchPullRequests();

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.github.com/graphql');
  assert.equal(calls[0].options.headers.Authorization, 'Bearer ghp_secret');
  assert.deepEqual(result.reviewRequested.map((item) => item.number), [1]);
  assert.deepEqual(result.authored.map((item) => item.number), [2, 3]);
});

test('searches only open pull requests for the signed in user', async () => {
  const { fetchFn, calls } = recordingFetch(
    graphqlResponse({ reviewRequested: { nodes: [] }, authored: { nodes: [] } }),
  );
  const client = createGithubClient({ token: 'ghp_secret', fetchFn });

  await client.fetchPullRequests();

  const { variables } = JSON.parse(calls[0].options.body);
  assert.equal(variables.reviewRequestedSearch, 'is:pr is:open archived:false review-requested:@me');
  assert.equal(variables.authoredSearch, 'is:pr is:open archived:false author:@me');
});

test('reports a rejected token with the http status', async () => {
  const { fetchFn } = recordingFetch(new Response('bad', { status: 401 }));
  const client = createGithubClient({ token: 'bad', fetchFn });

  await assert.rejects(client.fetchPullRequests(), /GitHub rejected the request \(401\)/);
});

test('reports graphql errors returned with a 200 status', async () => {
  const body = { errors: [{ message: 'Something broke' }] };
  const response = new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
  const { fetchFn } = recordingFetch(response);
  const client = createGithubClient({ token: 'ghp_secret', fetchFn });

  await assert.rejects(client.fetchPullRequests(), /Something broke/);
});
