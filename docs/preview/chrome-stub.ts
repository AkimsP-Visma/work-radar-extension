import packageJson from '../../package.json' with { type: 'json' };

// Just enough of the extension API for the real pages to run in an ordinary tab.
type StorageItems = Record<string, unknown>;
type StorageKeys = string | string[] | StorageItems | null;

const stored: StorageItems = {};

const storedEntries = (keys: string[]): [string, unknown][] =>
  keys.filter((key) => key in stored).map((key) => [key, stored[key]]);

const pick = (keys: StorageKeys): StorageItems => {
  if (keys === null) return { ...stored };
  if (typeof keys === 'string') return Object.fromEntries(storedEntries([keys]));
  if (Array.isArray(keys)) return Object.fromEntries(storedEntries(keys));
  // An object lists defaults, which saved values replace.
  return { ...keys, ...Object.fromEntries(storedEntries(Object.keys(keys))) };
};

const local = {
  get: async (keys: StorageKeys) => structuredClone(pick(keys)),
  set: async (items: StorageItems) => void Object.assign(stored, structuredClone(items)),
  remove: async (keys: string | string[]) => void [keys].flat().forEach((key) => delete stored[key]),
};

export const installChromeStub = (): void => {
  Object.assign(globalThis, {
    chrome: {
      storage: { local, onChanged: { addListener: () => {} } },
      runtime: {
        sendMessage: async () => ({ isRefreshed: true }),
        getManifest: () => ({ version: packageJson.version }),
        getURL: (path: string) => path,
        openOptionsPage: () => {},
      },
      tabs: { create: () => {} },
      windows: { create: async () => {} },
    },
  });
};
