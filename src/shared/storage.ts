import type { CalendarClientConfig } from './calendar-requests.ts';
import { isTokenStorageKey } from './secure-store.ts';
import type { Settings, Snapshot } from './types.ts';
import { isWorkflowRef, type WorkflowRef } from './workflow-ref.ts';

const SNAPSHOT_KEY = 'snapshot';

export const DEFAULT_SETTINGS: Settings = {
  jiraEmail: '',
  jiraFilterJql: '',
  isCalendarEnabled: true,
};

// Where earlier versions kept the tokens in plain text.
const PLAINTEXT_TOKEN_KEYS = ['githubToken', 'jiraToken'];

export const removePlaintextTokens = (): Promise<void> => chrome.storage.local.remove(PLAINTEXT_TOKEN_KEYS);

export const loadSettings = (): Promise<Settings> =>
  chrome.storage.local.get(DEFAULT_SETTINGS) as Promise<Settings>;

export const saveSettings = (settings: Settings): Promise<void> => chrome.storage.local.set(settings);

export const saveSnapshot = (snapshot: Snapshot): Promise<void> =>
  chrome.storage.local.set({ [SNAPSHOT_KEY]: snapshot });

export const loadSnapshot = async (): Promise<Snapshot | null> => {
  const stored = await chrome.storage.local.get(SNAPSHOT_KEY);
  return (stored[SNAPSHOT_KEY] as Snapshot | undefined) ?? null;
};

const KNOWN_IDS_KEY = 'knownWaitingIds';
const COLLAPSED_KEY = 'collapsedStatuses';
const WORKFLOWS_KEY = 'watchedWorkflows';
const CALENDAR_CLIENT_KEY = 'calendarClient';

export const loadKnownIds = async (): Promise<string[] | null> => {
  const stored = await chrome.storage.local.get(KNOWN_IDS_KEY);
  return (stored[KNOWN_IDS_KEY] as string[] | undefined) ?? null;
};

export const saveKnownIds = (ids: string[]): Promise<void> => chrome.storage.local.set({ [KNOWN_IDS_KEY]: ids });

export const loadCollapsedStatuses = async (): Promise<string[]> => {
  const stored = await chrome.storage.local.get(COLLAPSED_KEY);
  const value = stored[COLLAPSED_KEY];
  return Array.isArray(value) ? (value as string[]) : [];
};

export const saveCollapsedStatuses = (statuses: string[]): Promise<void> =>
  chrome.storage.local.set({ [COLLAPSED_KEY]: statuses });

export const loadWorkflowRefs = async (): Promise<WorkflowRef[]> => {
  const stored = await chrome.storage.local.get(WORKFLOWS_KEY);
  const value = stored[WORKFLOWS_KEY];
  return Array.isArray(value) ? value.filter(isWorkflowRef) : [];
};

export const saveWorkflowRefs = (refs: WorkflowRef[]): Promise<void> =>
  chrome.storage.local.set({ [WORKFLOWS_KEY]: refs });

export const loadCalendarClientConfig = async (): Promise<CalendarClientConfig | null> => {
  const stored = await chrome.storage.local.get(CALENDAR_CLIENT_KEY);
  return (stored[CALENDAR_CLIENT_KEY] as CalendarClientConfig | undefined) ?? null;
};

export const saveCalendarClientConfig = (config: CalendarClientConfig): Promise<void> =>
  chrome.storage.local.set({ [CALENDAR_CLIENT_KEY]: config });

export const onSnapshotChanged = (listener: (snapshot: Snapshot) => void): void => {
  chrome.storage.onChanged.addListener((changes, area) => {
    const newSnapshot = changes[SNAPSHOT_KEY]?.newValue as Snapshot | undefined;
    if (area === 'local' && newSnapshot) listener(newSnapshot);
  });
};

export const onSettingsChanged = (listener: () => void): void => {
  chrome.storage.onChanged.addListener((changes, area) => {
    const hasSettingsChange = Object.keys(changes).some(
      (key) => Object.hasOwn(DEFAULT_SETTINGS, key) || isTokenStorageKey(key),
    );
    if (area === 'local' && hasSettingsChange) listener();
  });
};
