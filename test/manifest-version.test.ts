import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { buildVersionName, releaseVersion, stampManifest } from '../scripts/manifest-version.mjs';

test('the release version appends the build number as a fourth part', () => {
  assert.equal(releaseVersion('0.5.4', '7'), '0.5.4.7');
});

test('a later build of a lower version is still below a higher version', () => {
  const parts = (version: string) => version.split('.').map(Number);
  const [older, newer] = [parts(releaseVersion('0.5.4', '99')), parts(releaseVersion('0.5.5', '1'))];
  const firstDifference = older.findIndex((part, index) => part !== newer[index]);
  assert.ok(older[firstDifference] < newer[firstDifference]);
});

test('a build number Chrome cannot accept is rejected', () => {
  for (const buildNumber of ['', 'abc', '-1', '1.5', '65536', undefined]) {
    assert.throws(() => releaseVersion('0.5.4', buildNumber), /build number/i);
  }
});

test('a base version that is not three parts is rejected', () => {
  assert.throws(() => releaseVersion('0.5', '1'), /version/i);
  assert.throws(() => releaseVersion('0.5.4.1', '1'), /version/i);
});

test('the version name carries the build time so two local builds differ', () => {
  const name = buildVersionName('0.5.4', new Date('2026-12-08T14:32:09Z'));
  assert.equal(name, '0.5.4-20261208T1432');
});

test('stamping changes only the given manifest fields', () => {
  const manifestPath = join(mkdtempSync(join(tmpdir(), 'manifest-')), 'manifest.json');
  writeFileSync(manifestPath, JSON.stringify({ name: 'Work Radar', version: '0.5.4' }));
  stampManifest(manifestPath, { version: '0.5.4.7', version_name: '0.5.4-x' });
  assert.deepEqual(JSON.parse(readFileSync(manifestPath, 'utf8')), {
    name: 'Work Radar',
    version: '0.5.4.7',
    version_name: '0.5.4-x',
  });
});
