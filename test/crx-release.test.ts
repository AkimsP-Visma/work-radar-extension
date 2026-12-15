import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildUpdatesXml, extensionIdFromPrivateKey, releaseManifestFields } from '../scripts/crx-release.mjs';

const privateKeyPem = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
}).privateKey;

test('the extension id is 32 letters from a to p and stable for one key', () => {
  const id = extensionIdFromPrivateKey(privateKeyPem);
  assert.match(id, /^[a-p]{32}$/);
  assert.equal(extensionIdFromPrivateKey(privateKeyPem), id);
});

test('another key gives another extension id', () => {
  const otherPem = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
  }).privateKey;
  assert.notEqual(extensionIdFromPrivateKey(otherPem), extensionIdFromPrivateKey(privateKeyPem));
});

test('updates.xml tells Chrome the newest version and where to download it', () => {
  const xml = buildUpdatesXml({
    extensionId: 'abcdefghijklmnopabcdefghijklmnop',
    crxUrl: 'https://example.github.io/repo/work-radar.crx',
    version: '1.2.3',
  });
  assert.match(xml, /appid="abcdefghijklmnopabcdefghijklmnop"/);
  assert.match(xml, /codebase="https:\/\/example\.github\.io\/repo\/work-radar\.crx"/);
  assert.match(xml, /version="1\.2\.3"/);
});

test('the released manifest updates from the feed the install policy points at', () => {
  const policyScript = readFileSync(new URL('../scripts/chrome-policy.ps1', import.meta.url), 'utf8');
  const pinnedFeedUrl = policyScript.match(/\$UpdatesUrl\s*=\s*'([^']+)'/)?.[1];
  assert.deepEqual(releaseManifestFields('1.2.3.4'), {
    version: '1.2.3.4',
    version_name: '1.2.3.4',
    update_url: pinnedFeedUrl,
  });
});
