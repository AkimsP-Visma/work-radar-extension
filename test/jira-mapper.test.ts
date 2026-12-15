import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapJiraIssues } from '../src/shared/jira-mapper.ts';

const BASE_URL = 'https://example.atlassian.net';

const issue = {
  key: 'ABC-12',
  fields: {
    summary: 'Do the thing',
    status: { name: 'In Progress', statusCategory: { key: 'indeterminate' } },
    priority: { name: 'High' },
    issuetype: { name: 'Bug' },
    labels: ['backend', 'support'],
    updated: '2026-11-23T08:00:00.000+0000',
  },
};

test('maps a Jira issue into a work item with a browse link', () => {
  const [item] = mapJiraIssues([issue], BASE_URL);

  assert.deepEqual(item, {
    source: 'jira',
    id: 'ABC-12',
    key: 'ABC-12',
    title: 'Do the thing',
    url: 'https://example.atlassian.net/browse/ABC-12',
    status: 'In Progress',
    statusCategory: 'indeterminate',
    priority: 'High',
    issueType: 'Bug',
    labels: [
      { name: 'backend', color: null },
      { name: 'support', color: null },
    ],
    isFlagged: false,
    updatedAt: '2026-11-23T08:00:00.000+0000',
  });
});

test('uses null priority when the project has priorities switched off', () => {
  const [item] = mapJiraIssues(
    [{ ...issue, fields: { ...issue.fields, priority: null } }],
    BASE_URL,
  );

  assert.equal(item.priority, null);
});

test('tolerates a trailing slash on the base url', () => {
  const [item] = mapJiraIssues([issue], `${BASE_URL}/`);

  assert.equal(item.url, 'https://example.atlassian.net/browse/ABC-12');
});
