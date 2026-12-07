import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  clearToken,
  getToken,
  hasToken,
  isTokenStorageKey,
  loadTokenPresence,
  loadTokens,
  setToken,
} from '../src/shared/secure-store.ts';

let stored: Record<string, unknown>;

beforeEach(() => {
  stored = {};
  (globalThis as { chrome?: unknown }).chrome = {
    storage: {
      local: {
        get: async (key: string) => (key in stored ? { [key]: stored[key] } : {}),
        set: async (items: Record<string, unknown>) => {
          Object.assign(stored, structuredClone(items));
        },
        remove: async (key: string) => {
          delete stored[key];
        },
      },
    },
  };
});

const GITHUB_TOKEN = 'ghp_abcdefghijklmnopqrstuvwxyz0123456789';
const JIRA_TOKEN = 'ATATT3xFfGF0abcdefghijklmnop';

test('a saved token reads back unchanged', async () => {
  await setToken('github', GITHUB_TOKEN);

  assert.equal(await getToken('github'), GITHUB_TOKEN);
});

test('surrounding whitespace is dropped when saving', async () => {
  await setToken('github', `  ${GITHUB_TOKEN}\n`);

  assert.equal(await getToken('github'), GITHUB_TOKEN);
});

test('a token nobody saved reads as missing', async () => {
  assert.equal(await getToken('jira'), null);
  assert.equal(await hasToken('jira'), false);
});

test('storage never holds a token in plain text or under a name that says token', async () => {
  await setToken('github', GITHUB_TOKEN);
  await setToken('jira', JIRA_TOKEN);

  const everythingStored = JSON.stringify(stored);
  assert.doesNotMatch(everythingStored, /ghp_|ATATT|abcdefghij/);
  assert.doesNotMatch(Object.keys(stored).join(' '), /token/i);
});

test('the two tokens do not disturb each other', async () => {
  await setToken('github', GITHUB_TOKEN);
  await setToken('jira', JIRA_TOKEN);
  await clearToken('github');

  assert.equal(await getToken('github'), null);
  assert.equal(await getToken('jira'), JIRA_TOKEN);
});

test('saving both tokens at once keeps both readable', async () => {
  await Promise.all([setToken('github', GITHUB_TOKEN), setToken('jira', JIRA_TOKEN)]);

  assert.deepEqual(await loadTokens(), { github: GITHUB_TOKEN, jira: JIRA_TOKEN });
});

test('the key made for the first token is reused for the next', async () => {
  await setToken('github', GITHUB_TOKEN);
  const keyAfterFirst = JSON.stringify(stored['seal.key']);
  await setToken('jira', JIRA_TOKEN);

  assert.equal(JSON.stringify(stored['seal.key']), keyAfterFirst);
  assert.equal(await getToken('github'), GITHUB_TOKEN);
});

test('a blank value clears the token', async () => {
  await setToken('github', GITHUB_TOKEN);
  await setToken('github', '   ');

  assert.equal(await hasToken('github'), false);
});

test('presence is reported per token without opening it', async () => {
  await setToken('jira', JIRA_TOKEN);

  assert.deepEqual(await loadTokenPresence(), { github: false, jira: true });
});

test('loading tokens gives empty text for a missing one', async () => {
  await setToken('jira', JIRA_TOKEN);

  assert.deepEqual(await loadTokens(), { github: '', jira: JIRA_TOKEN });
});

test('a token that cannot be opened loads as empty and is reported without its value', async () => {
  await setToken('github', GITHUB_TOKEN);
  delete stored['seal.key'];
  const logged: unknown[][] = [];
  const originalConsoleError = console.error;
  console.error = (...parts: unknown[]) => logged.push(parts);

  try {
    assert.deepEqual(await loadTokens(), { github: '', jira: '' });
  } finally {
    console.error = originalConsoleError;
  }

  assert.equal(logged.length, 1);
  assert.doesNotMatch(JSON.stringify(logged.map((parts) => parts.map(String))), /ghp_/);
});

test('recognizes the storage keys that hold tokens', () => {
  assert.equal(isTokenStorageKey('seal.github'), true);
  assert.equal(isTokenStorageKey('seal.jira'), true);
  assert.equal(isTokenStorageKey('seal.key'), false);
  assert.equal(isTokenStorageKey('snapshot'), false);
});
