import { test } from 'node:test';
import assert from 'node:assert/strict';
import { versionLabel } from '../src/shared/version-label.ts';

test('shows the build stamp when the manifest has one', () => {
  assert.equal(versionLabel({ version: '0.6.0', version_name: '0.6.0-20261215T1552' }), 'v0.6.0-20261215T1552');
});

test('falls back to the plain version without a build stamp', () => {
  assert.equal(versionLabel({ version: '0.6.0.12' }), 'v0.6.0.12');
});
