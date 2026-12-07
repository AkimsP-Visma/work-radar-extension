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

const countsResponse = (nodesByAlias) =>
  graphqlResponse(Object.fromEntries(Object.entries(nodesByAlias).map(([alias, nodes]) => [alias, { nodes }])));

test('counts the pull requests that mention each Jira key in one call', async () => {
  const { fetchFn, calls } = recordingFetch(
    countsResponse({
      key0: [{ state: 'OPEN', isDraft: false }, { state: 'MERGED', isDraft: false }],
      key1: [],
    }),
  );
  const client = createGithubClient({ token: 'ghp_secret', fetchFn });

  const counts = await client.fetchPullRequestCounts(['ABC-1', 'ABC-2']);

  assert.deepEqual(counts, {
    'ABC-1': { open: 1, draft: 0, merged: 1 },
    'ABC-2': { open: 0, draft: 0, merged: 0 },
  });
  assert.equal(calls.length, 1);
  const { variables } = JSON.parse(calls[0].options.body);
  assert.equal(variables.key0, '"ABC-1" in:title is:pr');
  assert.equal(variables.key1, '"ABC-2" in:title is:pr');
});

test('splits many keys over several calls and sends nothing for no keys', async () => {
  const { fetchFn, calls } = recordingFetch(countsResponse({}));
  const client = createGithubClient({ token: 'ghp_secret', fetchFn });

  assert.deepEqual(await client.fetchPullRequestCounts([]), {});
  assert.equal(calls.length, 0);

  const keys = Array.from({ length: 26 }, (_, index) => `ABC-${index}`);
  const emptyForEveryKey = () =>
    countsResponse(Object.fromEntries(keys.map((_, index) => [`key${index}`, []])));
  const manyCalls = [];
  const manyFetch = async (url, options) => {
    manyCalls.push(JSON.parse(options.body));
    return emptyForEveryKey();
  };
  await createGithubClient({ token: 'ghp_secret', fetchFn: manyFetch }).fetchPullRequestCounts(keys);

  assert.equal(manyCalls.length, 2);
});

test('verifies the token by asking who it belongs to', async () => {
  const { fetchFn, calls } = recordingFetch(graphqlResponse({ viewer: { login: 'octocat' } }));
  const client = createGithubClient({ token: 'ghp_x', fetchFn });

  assert.equal(await client.verifyAccount(), 'octocat');
  assert.equal(calls[0].options.headers.Authorization, 'Bearer ghp_x');
});

test('reports a rejected token when verifying', async () => {
  const { fetchFn } = recordingFetch(new Response('{}', { status: 401 }));
  const client = createGithubClient({ token: 'ghp_x', fetchFn });

  await assert.rejects(client.verifyAccount(), /GitHub rejected the request \(401\)/);
});
