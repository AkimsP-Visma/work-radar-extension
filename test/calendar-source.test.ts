import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SignedOutError } from '../src/shared/calendar-client.ts';
import { loadCalendar, localDay } from '../src/shared/calendar-source.ts';
import { badgeText, refreshRadar } from '../src/shared/radar.ts';
import { badgeTitle } from '../src/shared/waiting.ts';

const NOW = new Date(2026, 11, 17, 13, 10);
const SETTINGS = { jiraEmail: 'me@example.com', jiraFilterJql: '', isCalendarEnabled: true };
const MEETING = { id: 'm1', title: 'Planning', start: '2026-12-17T10:00:00.000Z', end: '2026-12-17T10:30:00.000Z' };

const recordingCalendar = (fetchMeetings = async () => [MEETING]) => {
  const calls = [];
  return {
    calls,
    fetchMeetings: async (email, day) => {
      calls.push({ email, day });
      return fetchMeetings();
    },
  };
};
const failingWith = (error) => recordingCalendar(async () => {
  throw error;
});
const quiet = (context) => context.mock.method(console, 'error', () => {});

test('holds the meetings of the current local day', { meta: { verifies: ['S-D51PCE'] } }, async () => {
  const calendar = recordingCalendar();
  const state = await loadCalendar(SETTINGS, calendar, NOW);

  assert.deepEqual(state, { meetings: [MEETING], failure: null });
  assert.deepEqual(calendar.calls[0].day, localDay(NOW));
});

test('asks for the new day after local midnight', { meta: { verifies: ['S-HVSDGG'] } }, async () => {
  const calendar = recordingCalendar();
  await loadCalendar(SETTINGS, calendar, new Date(2026, 11, 18, 0, 1));

  assert.equal(calendar.calls[0].day.startMs, new Date(2026, 11, 18).getTime());
  assert.equal(calendar.calls[0].day.endMs, new Date(2026, 11, 19).getTime());
});

test('sends no request and holds no calendar while it is turned off', { meta: { verifies: ['S-VX2GH5'] } }, async () => {
  const calendar = recordingCalendar();
  const snapshot = await refreshRadar({ settings: { ...SETTINGS, isCalendarEnabled: false }, githubClient: null, jiraClient: null, calendarClient: calendar, now: NOW });

  assert.equal(calendar.calls.length, 0);
  assert.equal('calendar' in snapshot, false);
});

test('asks for the email when none is saved, without a request', { meta: { verifies: ['S-TZ2XR5'] } }, async () => {
  const calendar = recordingCalendar();
  const state = await loadCalendar({ ...SETTINGS, jiraEmail: ' ' }, calendar, NOW);

  assert.equal(calendar.calls.length, 0);
  assert.equal(state.failure, 'Save your email in the settings to see your meetings.');
});

test('records a missing Google sign-in', async (context) => {
  quiet(context);
  const state = await loadCalendar(SETTINGS, failingWith(new SignedOutError()), NOW);

  assert.deepEqual(state, { meetings: [], failure: 'Not signed in to Google Calendar.' });
});

test('clears the failure once the user signs in again', { meta: { verifies: ['S-SFPJ4K'] } }, async (context) => {
  quiet(context);
  await loadCalendar(SETTINGS, failingWith(new SignedOutError()), NOW);
  const state = await loadCalendar(SETTINGS, recordingCalendar(), NOW);

  assert.deepEqual(state, { meetings: [MEETING], failure: null });
});

test('records an unreadable calendar with its reason', { meta: { verifies: ['S-7HHQAB'] } }, async (context) => {
  quiet(context);
  const state = await loadCalendar(SETTINGS, failingWith(new Error('Google Calendar answered 500.')), NOW);

  assert.equal(state.failure, 'Google Calendar could not be read. Google Calendar answered 500.');
  assert.deepEqual(state.meetings, []);
});

const workingGithub = {
  fetchPullRequests: async () => ({ reviewRequested: [{ source: 'github', id: 'pr-1' }], authored: [], assigned: [] }),
  fetchPullRequestCounts: async () => ({}),
};

test('puts the meetings in the snapshot', { meta: { verifies: ['S-7S7FWC'] } }, async () => {
  const snapshot = await refreshRadar({ settings: SETTINGS, githubClient: null, jiraClient: null, calendarClient: recordingCalendar(), now: NOW });

  assert.deepEqual(snapshot.calendar.meetings, [MEETING]);
});

test('does not count a meeting that starts soon in the badge', { meta: { verifies: ['S-JNEESC'] } }, async () => {
  const soon = { ...MEETING, start: new Date(NOW.getTime() + 2 * 60_000).toISOString() };
  const snapshot = await refreshRadar({ settings: SETTINGS, githubClient: null, jiraClient: null, calendarClient: recordingCalendar(async () => [soon]), now: NOW });

  assert.equal(badgeText(snapshot), '');
});

test('keeps the badge count when the calendar fails', { meta: { verifies: ['S-E5J4ZE'] } }, async (context) => {
  quiet(context);
  const snapshot = await refreshRadar({ settings: SETTINGS, githubClient: workingGithub, jiraClient: null, calendarClient: failingWith(new SignedOutError()), now: NOW });

  assert.equal(badgeText(snapshot), '1');
  assert.doesNotMatch(badgeTitle(snapshot), /Calendar/);
});

test('keeps the meetings when Jira fails', { meta: { verifies: ['S-3KEC5Z'] } }, async () => {
  const brokenJira = { searchIssues: async () => { throw new Error('Jira is down'); } };
  const snapshot = await refreshRadar({ settings: SETTINGS, githubClient: null, jiraClient: brokenJira, calendarClient: recordingCalendar(), now: NOW });

  assert.equal(snapshot.errors.jira, 'Jira is down');
  assert.deepEqual(snapshot.calendar.meetings, [MEETING]);
});
