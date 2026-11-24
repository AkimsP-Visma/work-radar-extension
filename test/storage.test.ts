import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCollapsedStatuses } from '../src/shared/storage.ts';

const stubStoredValue = (value: unknown) => {
  (globalThis as { chrome?: unknown }).chrome = {
    storage: { local: { get: async (key: string) => ({ [key]: value }) } },
  };
};

test('collapsed statuses load as an empty list when the stored value is not a list', async () => {
  stubStoredValue({});

  assert.deepEqual(await loadCollapsedStatuses(), []);
});

test('collapsed statuses load as stored when the stored value is a list', async () => {
  stubStoredValue(['testing']);

  assert.deepEqual(await loadCollapsedStatuses(), ['testing']);
});
