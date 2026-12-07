import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addWorkflow, parseWorkflowUrl, removeWorkflow } from '../src/shared/workflow-ref.ts';

const CICD = { owner: 'Visma-Horizon-4', repo: 'Numo.WorkTimePlanning.App', file: 'cicd.yml' };

test('reads owner, repository and file from a workflow url', () => {
  const url = 'https://github.com/Visma-Horizon-4/Numo.WorkTimePlanning.App/actions/workflows/cicd.yml';
  assert.deepEqual(parseWorkflowUrl(url), CICD);
});

test('ignores whitespace, a query, a fragment and a trailing slash', () => {
  const url = '  https://github.com/Visma-Horizon-4/Numo.WorkTimePlanning.App/actions/workflows/cicd.yml/?query=branch%3Amain#x ';
  assert.deepEqual(parseWorkflowUrl(url), CICD);
});

test('accepts a .yaml file', () => {
  assert.equal(parseWorkflowUrl('https://github.com/a/b/actions/workflows/build.yaml')?.file, 'build.yaml');
});

test('rejects anything that is not a workflow url on github.com', () => {
  const rejected = [
    '',
    'cicd.yml',
    'https://github.com/a/b',
    'https://github.com/a/b/actions',
    'https://github.com/a/b/actions/runs/123',
    'https://github.com/a/b/actions/workflows/readme.md',
    'http://github.com/a/b/actions/workflows/cicd.yml',
    'https://evil.example/a/b/actions/workflows/cicd.yml',
    'https://github.com.evil.example/a/b/actions/workflows/cicd.yml',
  ];
  for (const text of rejected) assert.equal(parseWorkflowUrl(text), null, text);
});

test('adds a workflow once, ignoring owner and repository letter case', () => {
  const once = addWorkflow([], CICD);
  const twice = addWorkflow(once, { ...CICD, owner: 'visma-horizon-4', repo: 'numo.worktimeplanning.app' });
  assert.deepEqual(twice, [CICD]);
});

test('removes only the matching workflow', () => {
  const other = { owner: 'a', repo: 'b', file: 'ci.yml' };
  assert.deepEqual(removeWorkflow([CICD, other], CICD), [other]);
});
