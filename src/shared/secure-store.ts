import { generateSealKey, seal, unseal, type SealedValue } from './seal.ts';
import type { TokenName, TokenPresence, Tokens } from './types.ts';

export const TOKEN_NAMES: readonly TokenName[] = ['github', 'jira'];

// Neutral names on purpose: a scan of the profile for "token" must not find them.
const KEY_STORAGE_KEY = 'seal.key';
const sealedStorageKey = (name: TokenName): string => `seal.${name}`;

export const isTokenStorageKey = (storageKey: string): boolean =>
  TOKEN_NAMES.some((name) => sealedStorageKey(name) === storageKey);

const readKey = async (): Promise<JsonWebKey | null> => {
  const stored = await chrome.storage.local.get(KEY_STORAGE_KEY);
  return (stored[KEY_STORAGE_KEY] as JsonWebKey | undefined) ?? null;
};

const readSealed = async (name: TokenName): Promise<SealedValue | null> => {
  const stored = await chrome.storage.local.get(sealedStorageKey(name));
  return (stored[sealedStorageKey(name)] as SealedValue | undefined) ?? null;
};

const readOrCreateKey = async (): Promise<JsonWebKey> => {
  const existing = await readKey();
  if (existing) return existing;
  const created = await generateSealKey();
  await chrome.storage.local.set({ [KEY_STORAGE_KEY]: created });
  return created;
};

// Two saves at once would each create a key, and the second would orphan what the first sealed.
let pendingKey: Promise<JsonWebKey> | null = null;
const keyForSealing = (): Promise<JsonWebKey> => {
  pendingKey ??= readOrCreateKey().finally(() => {
    pendingKey = null;
  });
  return pendingKey;
};

export const hasToken = async (name: TokenName): Promise<boolean> => (await readSealed(name)) !== null;

export const clearToken = (name: TokenName): Promise<void> => chrome.storage.local.remove(sealedStorageKey(name));

// A blank value clears the token, so "empty" means one thing everywhere.
export const setToken = async (name: TokenName, value: string): Promise<void> => {
  const token = value.trim();
  if (token === '') return clearToken(name);
  const sealed = await seal(await keyForSealing(), token);
  await chrome.storage.local.set({ [sealedStorageKey(name)]: sealed });
};

export const getToken = async (name: TokenName): Promise<string | null> => {
  const sealed = await readSealed(name);
  if (!sealed) return null;
  const key = await readKey();
  if (!key) throw new Error(`The key for the saved ${name} credential is missing.`);
  return unseal(key, sealed);
};

export const loadTokenPresence = async (): Promise<TokenPresence> => {
  const [github, jira] = await Promise.all(TOKEN_NAMES.map(hasToken));
  return { github, jira };
};

const loadTokenOrEmpty = async (name: TokenName): Promise<string> => {
  try {
    return (await getToken(name)) ?? '';
  } catch (error) {
    console.error(`Work Radar: the saved ${name} credential could not be opened; enter it again in settings:`, error);
    return '';
  }
};

// Opens the tokens right before use and keeps nothing: only the service worker should call this.
export const loadTokens = async (): Promise<Tokens> => {
  const [github, jira] = await Promise.all(TOKEN_NAMES.map(loadTokenOrEmpty));
  return { github, jira };
};
