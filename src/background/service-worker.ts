import { createClients } from '../shared/clients.ts';
import { badgeText, refreshRadar } from '../shared/radar.ts';
import { loadSettings, onSettingsChanged, saveSnapshot } from '../shared/storage.ts';
import { REFRESH_MESSAGE } from '../shared/messages.ts';

const POLL_ALARM_NAME = 'poll';
const POLL_INTERVAL_MINUTES = 2;
const BADGE_COLOR = '#dc2626';
const BADGE_FAILURE_COLOR = '#d97706';

const refresh = async (): Promise<void> => {
  const settings = await loadSettings();
  const { githubClient, jiraClient } = createClients(settings);
  const snapshot = await refreshRadar({ settings, githubClient, jiraClient });

  for (const [source, message] of Object.entries(snapshot.errors)) {
    console.error(`Work Radar: ${source} refresh failed: ${message}`);
  }

  await saveSnapshot(snapshot);
  const text = badgeText(snapshot);
  await chrome.action.setBadgeText({ text });
  await chrome.action.setBadgeBackgroundColor({ color: text === '!' ? BADGE_FAILURE_COLOR : BADGE_COLOR });
};

const startPolling = (): void => {
  chrome.alarms.create(POLL_ALARM_NAME, { periodInMinutes: POLL_INTERVAL_MINUTES });
  void refresh();
};

chrome.runtime.onInstalled.addListener(startPolling);
chrome.runtime.onStartup.addListener(startPolling);

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === POLL_ALARM_NAME) void refresh();
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message !== REFRESH_MESSAGE) return false;
  refresh().then(() => sendResponse({ isRefreshed: true }));
  return true;
});

onSettingsChanged(() => void refresh());
