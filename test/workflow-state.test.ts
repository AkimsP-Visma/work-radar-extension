import { test } from 'node:test';
import assert from 'node:assert/strict';
import { workflowStateOf } from '../src/shared/workflow-state.ts';

test('a run that has not finished is queued or running', () => {
  assert.equal(workflowStateOf('queued', null), 'queued');
  assert.equal(workflowStateOf('waiting', null), 'queued');
  assert.equal(workflowStateOf('in_progress', null), 'running');
});

test('a finished run takes its state from the conclusion', () => {
  assert.equal(workflowStateOf('completed', 'success'), 'success');
  assert.equal(workflowStateOf('completed', 'failure'), 'failure');
  assert.equal(workflowStateOf('completed', 'timed_out'), 'failure');
  assert.equal(workflowStateOf('completed', 'startup_failure'), 'failure');
  assert.equal(workflowStateOf('completed', 'cancelled'), 'cancelled');
  assert.equal(workflowStateOf('completed', 'skipped'), 'skipped');
  assert.equal(workflowStateOf('completed', 'neutral'), 'skipped');
});

test('an action_required finished run is not reported as passed', () => {
  assert.equal(workflowStateOf('completed', 'action_required'), 'queued');
});
