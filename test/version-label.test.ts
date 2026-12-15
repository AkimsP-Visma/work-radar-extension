import { test } from 'node:test';
import assert from 'node:assert/strict';
import { releaseNotesUrl, versionLabel } from '../src/shared/version-label.ts';

const RELEASES = 'https://github.com/AkimsP-Visma/work-radar-extension/releases';

test('labels the version with a leading v', () => {
  assert.equal(versionLabel('0.6.0.11'), 'v0.6.0.11');
});

test('links a released build to the notes of its own release', () => {
  assert.equal(releaseNotesUrl('0.6.0.11'), `${RELEASES}/tag/v0.6.0.11`);
});

test('links a local build, which has no release, to the list of releases', () => {
  assert.equal(releaseNotesUrl('0.6.0'), RELEASES);
});
