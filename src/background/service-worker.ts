import { createCalendarClient } from '../shared/calendar-client.ts';
import { createClients } from '../shared/clients.ts';
import { badgeText, refreshRadar } from '../shared/radar.ts';
import { loadTokens } from '../shared/secure-store.ts';
import {
  loadCalendarClientConfig,
  loadSettings,
  loadSnapshot,
  loadWorkflowRefs,
  onSettingsChanged,
  removePlaintextTokens,
  saveCalendarClientConfig,
  saveSnapshot,
} from '../shared/storage.ts';
import { isCalendarAnswerRequest, isCredentialTestRequest, isJiraRequest, REFRESH_MESSAGE } from '../shared/messages.ts';
import { answerCalendarRequest } from './calendar-requests.ts';
import { badgeTitle } from '../shared/waiting.ts';
import { answerCredentialTest } from './credential-test.ts';
import { answerJiraRequest } from './jira-requests.ts';
import { announceNewItems } from './notifications.ts';

const DASHBOARD_PATH = 'src/dashboard/dashboard.html';
const POLL_ALARM_NAME = 'poll';
const POLL_INTERVAL_MINUTES = 2;
const BADGE_COLOR = '#dc2626';
const BADGE_FAILURE_COLOR = '#d97706';

// Tokens are opened here, right before a call, and never kept: only this worker holds them in the clear.
const loadSavedCredentials = async () => ({ settings: await loadSettings(), tokens: await loadTokens() });

const loadClients = async () => {
  const { settings, tokens } = await loadSavedCredentials();
  return { settings, ...createClients(settings, tokens) };
};

const calendarClient = createCalendarClient({
  configStore: { load: loadCalendarClientConfig, save: saveCalendarClientConfig },
});

const refresh = async (): Promise<void> => {
  const { settings, githubClient, jiraClient } = await loadClients();
  const workflowRefs = await loadWorkflowRefs();
  const snapshot = await refreshRadar({
    settings,
    githubClient,
    jiraClient,
    calendarClient: settings.isCalendarEnabled ? calendarClient : null,
    workflowRefs,
  });

  for (const [source, message] of Object.entries(snapshot.errors)) {
    console.error(`Work Radar: ${source} refresh failed: ${message}`);
  }

  await saveSnapshot(snapshot);
  const text = badgeText(snapshot);
  await chrome.action.setBadgeText({ text });
  await chrome.action.setBadgeBackgroundColor({ color: text === '!' ? BADGE_FAILURE_COLOR : BADGE_COLOR });
  await chrome.action.setTitle({ title: badgeTitle(snapshot) });

  // Last, so a notification problem never costs the user the badge or the refresh result.
  await announceNewItems(snapshot).catch((error) => console.error('Work Radar: notifying failed:', error));
};

const openNotificationTarget = (notificationId: string): void => {
  const isItemUrl = notificationId.startsWith('https://');
  const url = isItemUrl ? notificationId : chrome.runtime.getURL(DASHBOARD_PATH);
  void chrome.tabs.create({ url });
  void chrome.notifications.clear(notificationId);
};

chrome.notifications.onClicked.addListener(openNotificationTarget);

const startPolling = (): void => {
  chrome.alarms.create(POLL_ALARM_NAME, { periodInMinutes: POLL_INTERVAL_MINUTES });
  void refresh();
};

chrome.storage.local
  .setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' })
  .catch((error) => console.error('Work Radar: restricting storage access failed:', error));

chrome.runtime.onInstalled.addListener(() => {
  removePlaintextTokens().catch((error) => console.error('Work Radar: removing old plain-text tokens failed:', error));
});
chrome.runtime.onInstalled.addListener(startPolling);
chrome.runtime.onStartup.addListener(startPolling);

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === POLL_ALARM_NAME) void refresh();
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message === REFRESH_MESSAGE) {
    refresh().then(() => sendResponse({ isRefreshed: true }));
    return true;
  }
  if (isJiraRequest(message)) {
    answerJiraRequest(message, async () => (await loadClients()).jiraClient).then(sendResponse);
    return true;
  }
  if (isCalendarAnswerRequest(message)) {
    answerCalendarRequest(message, { loadSettings, loadSnapshot, calendarClient, refresh }).then(sendResponse);
    return true;
  }
  if (isCredentialTestRequest(message)) {
    answerCredentialTest(message, loadSavedCredentials).then(sendResponse);
    return true;
  }
  return false;
});

onSettingsChanged(() => void refresh());
