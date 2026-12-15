import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createJiraClient } from '../src/shared/jira-client.ts';

const credentials = {
  baseUrl: 'https://example.atlassian.net/',
  email: 'me@example.com',
  token: 'secret-token',
};

const jsonResponse = (body, init = {}) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
    ...init,
  });

const recordingFetch = (response) => {
  const calls = [];
  const fetchFn = async (url, options) => {
    calls.push({ url, options });
    return response;
  };
  return { fetchFn, calls };
};

const FLAGGED_FIELD_ID = 'customfield_10021';
const FIELDS = [
  { id: 'summary', name: 'Summary' },
  { id: FLAGGED_FIELD_ID, name: 'Flagged' },
];

// Answers the field lookup with the site's fields and every other request with the given response.
const siteFetch = (response, fields = FIELDS) => {
  const calls = [];
  const fetchFn = async (url, options) => {
    calls.push({ url, options });
    return url.endsWith('/rest/api/2/field') ? jsonResponse(fields) : response.clone();
  };
  const searchCalls = () => calls.filter((call) => call.url.includes('/search/jql'));
  return { fetchFn, calls, searchCalls };
};

test('searches with basic auth against the v2 search endpoint', async () => {
  const { fetchFn, searchCalls } = siteFetch(jsonResponse({ issues: [] }));
  const client = createJiraClient({ ...credentials, fetchFn });

  await client.searchIssues('assignee = currentUser()');

  const calls = searchCalls();
  const url = new URL(calls[0].url);
  assert.equal(url.origin + url.pathname, 'https://example.atlassian.net/rest/api/2/search/jql');
  assert.equal(url.searchParams.get('jql'), 'assignee = currentUser()');
  assert.equal(url.searchParams.get('fields'), `summary,status,priority,issuetype,labels,updated,${FLAGGED_FIELD_ID}`);
  assert.equal(
    calls[0].options.headers.Authorization,
    `Basic ${btoa('me@example.com:secret-token')}`,
  );
  assert.equal(calls[0].options.redirect, 'manual');
});

test('returns issues mapped into work items', async () => {
  const body = {
    issues: [
      {
        key: 'ABC-1',
        fields: {
          summary: 'Hello',
          status: { name: 'To Do', statusCategory: { key: 'new' } },
          priority: null,
          issuetype: { name: 'Task' },
          labels: [],
          updated: '2026-11-23T08:00:00.000+0000',
        },
      },
    ],
  };
  const { fetchFn } = siteFetch(jsonResponse(body));
  const client = createJiraClient({ ...credentials, fetchFn });

  const items = await client.searchIssues('project = ABC');

  assert.equal(items.length, 1);
  assert.equal(items[0].url, 'https://example.atlassian.net/browse/ABC-1');
  assert.equal(items[0].isFlagged, false);
});

test('marks an issue as flagged when its Flagged field holds an entry', async () => {
  const fields = { summary: 'Hello', status: { name: 'To Do', statusCategory: { key: 'new' } }, priority: null, issuetype: { name: 'Task' }, labels: [], updated: '2026-11-23T08:00:00.000+0000' };
  const body = {
    issues: [
      { key: 'ABC-1', fields: { ...fields, [FLAGGED_FIELD_ID]: [{ value: 'Impediment' }] } },
      { key: 'ABC-2', fields: { ...fields, [FLAGGED_FIELD_ID]: null } },
    ],
  };
  const { fetchFn } = siteFetch(jsonResponse(body));
  const client = createJiraClient({ ...credentials, fetchFn });

  const items = await client.searchIssues('project = ABC');

  assert.deepEqual(items.map((item) => item.isFlagged), [true, false]);
});

test('looks the Flagged field up once for several searches', async () => {
  const { fetchFn, calls } = siteFetch(jsonResponse({ issues: [] }));
  const client = createJiraClient({ ...credentials, fetchFn });

  await Promise.all([client.searchIssues('a = b'), client.searchIssues('c = d')]);

  assert.equal(calls.filter((call) => call.url.endsWith('/rest/api/2/field')).length, 1);
});

test('still loads issues, without flags, when the site has no Flagged field', async () => {
  const { fetchFn, searchCalls } = siteFetch(jsonResponse({ issues: [] }), [{ id: 'summary', name: 'Summary' }]);
  const client = createJiraClient({ ...credentials, fetchFn });

  await client.searchIssues('project = ABC');

  assert.equal(new URL(searchCalls()[0].url).searchParams.get('fields'), 'summary,status,priority,issuetype,labels,updated');
});

test('still loads issues when the field lookup fails', async (context) => {
  context.mock.method(console, 'warn', () => {});
  const fetchFn = async (url) => (url.endsWith('/rest/api/2/field') ? new Response('no', { status: 500 }) : jsonResponse({ issues: [] }));
  const client = createJiraClient({ ...credentials, fetchFn });

  assert.deepEqual(await client.searchIssues('project = ABC'), []);
});

test('reports a rejected token with the http status', async () => {
  const { fetchFn } = recordingFetch(new Response('nope', { status: 401 }));
  const client = createJiraClient({ ...credentials, fetchFn });

  await assert.rejects(client.searchIssues('project = ABC'), /Jira rejected the request \(401\)/);
});

test('treats a redirect as a wrong base url or sign-in page', async () => {
  const redirect = { type: 'opaqueredirect', status: 0, ok: false };
  const { fetchFn } = recordingFetch(redirect);
  const client = createJiraClient({ ...credentials, fetchFn });

  await assert.rejects(client.searchIssues('project = ABC'), /redirected/);
});

test('treats an html page as a wrong base url', async () => {
  const html = new Response('<html></html>', {
    status: 200,
    headers: { 'content-type': 'text/html' },
  });
  const { fetchFn } = recordingFetch(html);
  const client = createJiraClient({ ...credentials, fetchFn });

  await assert.rejects(client.searchIssues('project = ABC'), /not JSON/);
});

test('lists the transitions Jira allows for an issue, named by the status they lead to', async () => {
  const body = { transitions: [{ id: '31', name: 'Start work', to: { name: 'In Progress' } }, { id: '41', name: 'Done' }] };
  const { fetchFn, calls } = recordingFetch(jsonResponse(body));
  const client = createJiraClient({ ...credentials, fetchFn });

  const transitions = await client.getTransitions('ABC-1');

  assert.equal(calls[0].url, 'https://example.atlassian.net/rest/api/2/issue/ABC-1/transitions');
  assert.equal(calls[0].options.method, 'GET');
  assert.deepEqual(transitions, [
    { id: '31', targetStatus: 'In Progress' },
    { id: '41', targetStatus: 'Done' },
  ]);
});

test('moves an issue by posting the chosen transition id', async () => {
  const { fetchFn, calls } = recordingFetch(new Response(null, { status: 204 }));
  const client = createJiraClient({ ...credentials, fetchFn });

  await client.transitionIssue('ABC-1', '31');

  assert.equal(calls[0].url, 'https://example.atlassian.net/rest/api/2/issue/ABC-1/transitions');
  assert.equal(calls[0].options.method, 'POST');
  assert.deepEqual(JSON.parse(calls[0].options.body), { transition: { id: '31' } });
  assert.equal(calls[0].options.headers['Content-Type'], 'application/json');
  assert.equal(calls[0].options.headers['X-Atlassian-Token'], 'no-check');
  assert.equal(calls[0].options.redirect, 'manual');
});

test('reports why Jira refused a transition', async () => {
  const refusal = jsonResponse({ errorMessages: [], errors: { resolution: 'Resolution is required.' } }, { status: 400 });
  const { fetchFn } = recordingFetch(refusal);
  const client = createJiraClient({ ...credentials, fetchFn });

  await assert.rejects(client.transitionIssue('ABC-1', '41'), /Jira refused the move \(400\): Resolution is required\./);
});

test('verifies the credentials by reading the signed-in account', async () => {
  const { fetchFn, calls } = recordingFetch(jsonResponse({ accountId: 'abc123', displayName: 'Ada Lovelace' }));
  const client = createJiraClient({ ...credentials, fetchFn });

  assert.equal(await client.verifyAccount(), 'Ada Lovelace');
  assert.equal(calls[0].url, 'https://example.atlassian.net/rest/api/2/myself');
  assert.equal(calls[0].options.redirect, 'manual');
});

test('reports rejected credentials when verifying', async () => {
  const { fetchFn } = recordingFetch(jsonResponse({}, { status: 401 }));
  const client = createJiraClient({ ...credentials, fetchFn });

  await assert.rejects(client.verifyAccount(), /Jira rejected the request \(401\)/);
});

test('rejects an answer that names no account, as when Jira ignored the credentials', async () => {
  const { fetchFn } = recordingFetch(jsonResponse({ displayName: 'Anonymous' }));
  const client = createJiraClient({ ...credentials, fetchFn });

  await assert.rejects(client.verifyAccount(), /did not recognise/);
});

test('sends no cookies, so only the API token can authenticate a request', async () => {
  const calls = [];
  const fetchFn = async (url, options) => {
    calls.push({ url, options });
    return jsonResponse({ issues: [], transitions: [], accountId: 'abc123' });
  };
  const client = createJiraClient({ ...credentials, fetchFn });

  await client.searchIssues('project = ABC');
  await client.getTransitions('ABC-1');
  await client.transitionIssue('ABC-1', '31');
  await client.verifyAccount();

  assert.equal(calls.length, 5);
  assert.deepEqual(calls.map((call) => call.options.credentials), Array(5).fill('omit'));
});
