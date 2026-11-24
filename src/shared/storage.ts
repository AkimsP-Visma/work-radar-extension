import type { Settings, Snapshot } from './types.ts';

const SNAPSHOT_KEY = 'snapshot';

export const DEFAULT_SETTINGS: Settings = {
  githubToken: '',
  jiraEmail: '',
  jiraToken: '',
  jiraFilterJql: '',
};

export const loadSettings = (): Promise<Settings> =>
  chrome.storage.local.get(DEFAULT_SETTINGS) as Promise<Settings>;

export const saveSettings = (settings: Settings): Promise<void> => chrome.storage.local.set(settings);

export const saveSnapshot = (snapshot: Snapshot): Promise<void> =>
  chrome.storage.local.set({ [SNAPSHOT_KEY]: snapshot });

export const loadSnapshot = async (): Promise<Snapshot | null> => {
  const stored = await chrome.storage.local.get(SNAPSHOT_KEY);
  return (stored[SNAPSHOT_KEY] as Snapshot | undefined) ?? null;
};

export const onSnapshotChanged = (listener: (snapshot: Snapshot) => void): void => {
  chrome.storage.onChanged.addListener((changes, area) => {
    const newSnapshot = changes[SNAPSHOT_KEY]?.newValue as Snapshot | undefined;
    if (area === 'local' && newSnapshot) listener(newSnapshot);
  });
};

export const onSettingsChanged = (listener: () => void): void => {
  chrome.storage.onChanged.addListener((changes, area) => {
    const hasSettingsChange = Object.keys(DEFAULT_SETTINGS).some((key) => key in changes);
    if (area === 'local' && hasSettingsChange) listener();
  });
};
