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
  mergeable: 'UNKNOWN',
  reviewRequests: { totalCount: 0 },
  latestOpinionatedReviews: { nodes: [] },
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
      assigned: { nodes: [pullRequestNode(4)] },
    }),
  );
  const client = createGithubClient({ token: 'ghp_secret', fetchFn });

  const result = await client.fetchPullRequests();

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.github.com/graphql');
  assert.equal(calls[0].options.headers.Authorization, 'Bearer ghp_secret');
  assert.deepEqual(result.reviewRequested.map((item) => item.number), [1]);
  assert.deepEqual(result.authored.map((item) => item.number), [2, 3]);
  assert.deepEqual(result.assigned.map((item) => item.number), [4]);
});

test('searches only open pull requests for the signed in user', async () => {
  const { fetchFn, calls } = recordingFetch(
    graphqlResponse({ reviewRequested: { nodes: [] }, authored: { nodes: [] }, assigned: { nodes: [] } }),
  );
  const client = createGithubClient({ token: 'ghp_secret', fetchFn });

  await client.fetchPullRequests();

  const { variables } = JSON.parse(calls[0].options.body);
  assert.equal(variables.reviewRequestedSearch, 'is:pr is:open archived:false review-requested:@me');
  assert.equal(variables.authoredSearch, 'is:pr is:open archived:false author:@me');
  assert.equal(variables.assignedSearch, 'is:pr is:open archived:false assignee:@me');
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
    'ABC-1': { open: 1, draft: 0, merged: 1, approved: 0 },
    'ABC-2': { open: 0, draft: 0, merged: 0, approved: 0 },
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

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const routedFetch = (routes) => {
  const calls = [];
  const fetchFn = async (url, options) => {
    calls.push({ url, options });
    const path = new URL(url).pathname + new URL(url).search;
    const route = Object.entries(routes).find(([prefix]) => path.startsWith(prefix));
    return route ? route[1] : jsonResponse({ message: 'Not Found' }, 404);
  };
  return { fetchFn, calls };
};

const CICD_REF = { owner: 'acme', repo: 'widgets', file: 'cicd.yml' };

test('reads the latest run of a workflow on the default branch', async () => {
  const { fetchFn, calls } = routedFetch({
    '/repos/acme/widgets/actions/workflows/cicd.yml/runs': jsonResponse({
      workflow_runs: [
        { status: 'completed', conclusion: 'failure', html_url: 'https://github.com/acme/widgets/actions/runs/9', run_started_at: '2026-12-07T08:40:00Z', updated_at: '2026-12-07T09:00:00Z' },
      ],
    }),
    '/repos/acme/widgets/actions/workflows/cicd.yml': jsonResponse({ name: 'CI/CD', html_url: 'https://github.com/acme/widgets/blob/main/.github/workflows/cicd.yml' }),
    '/repos/acme/widgets': jsonResponse({ default_branch: 'develop' }),
  });

  const status = await createGithubClient({ token: 'secret', fetchFn }).fetchWorkflowStatus(CICD_REF);

  assert.deepEqual(status, {
    ref: CICD_REF,
    name: 'CI/CD',
    state: 'failure',
    url: 'https://github.com/acme/widgets/actions/workflows/cicd.yml',
    runUrl: 'https://github.com/acme/widgets/actions/runs/9',
    eventAt: '2026-12-07T09:00:00Z',
  });
  const runsCall = calls.find((call) => call.url.includes('/runs'));
  assert.match(runsCall.url, /branch=develop/);
  assert.match(runsCall.url, /per_page=1/);
  assert.equal(runsCall.options.headers.Authorization, 'Bearer secret');
});

test('a workflow that has never run shows no state and has no run to open', async () => {
  const { fetchFn } = routedFetch({
    '/repos/acme/widgets/actions/workflows/cicd.yml/runs': jsonResponse({ workflow_runs: [] }),
    '/repos/acme/widgets/actions/workflows/cicd.yml': jsonResponse({ name: 'CI/CD', html_url: 'https://github.com/acme/widgets/blob/main/.github/workflows/cicd.yml' }),
    '/repos/acme/widgets': jsonResponse({ default_branch: 'main' }),
  });

  const status = await createGithubClient({ token: 'secret', fetchFn }).fetchWorkflowStatus(CICD_REF);

  assert.equal(status.state, 'none');
  assert.equal(status.url, 'https://github.com/acme/widgets/actions/workflows/cicd.yml');
  assert.equal(status.runUrl, null);
  assert.equal(status.eventAt, null);
});

test('a run still going is dated by when it started, a finished one by when it ended', async () => {
  const statusOf = async (run) => {
    const { fetchFn } = routedFetch({
      '/repos/acme/widgets/actions/workflows/cicd.yml/runs': jsonResponse({ workflow_runs: [{ html_url: 'r', ...run }] }),
      '/repos/acme/widgets/actions/workflows/cicd.yml': jsonResponse({ name: 'CI/CD', html_url: 'w' }),
      '/repos/acme/widgets': jsonResponse({ default_branch: 'main' }),
    });
    return createGithubClient({ token: 'secret', fetchFn }).fetchWorkflowStatus(CICD_REF);
  };
  const times = { run_started_at: '2026-12-07T08:40:00Z', created_at: '2026-12-07T08:39:00Z', updated_at: '2026-12-07T08:59:00Z' };

  assert.equal((await statusOf({ status: 'in_progress', conclusion: null, ...times })).eventAt, '2026-12-07T08:40:00Z');
  assert.equal((await statusOf({ status: 'queued', conclusion: null, ...times, run_started_at: null })).eventAt, '2026-12-07T08:39:00Z');
  assert.equal((await statusOf({ status: 'completed', conclusion: 'success', ...times })).eventAt, '2026-12-07T08:59:00Z');
});

test('explains that the token may lack access when the workflow is not found', async () => {
  const { fetchFn } = routedFetch({});

  await assert.rejects(
    createGithubClient({ token: 'secret', fetchFn }).fetchWorkflowStatus(CICD_REF),
    /Actions: read/,
  );
});
