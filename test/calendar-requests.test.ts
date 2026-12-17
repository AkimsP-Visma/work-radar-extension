import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answerCalendarRequest } from '../src/background/calendar-requests.ts';
import { CALENDAR_ANSWER_MESSAGE, isCalendarAnswerRequest } from '../src/shared/messages.ts';

const SETTINGS = { jiraEmail: 'me@example.com', isCalendarEnabled: true };
const INVITE = { id: 'weekly_20261217T093000Z', canAnswer: true, response: 'notAnswered' };
const OWN = { id: 'own', canAnswer: false, response: 'accepted' };
const snapshotWith = (...meetings) => ({ calendar: { meetings, failure: null } });

const dependencies = ({ answer = async () => {}, meetings = [INVITE, OWN] } = {}) => {
  const answers = [];
  let refreshCount = 0;
  return {
    answers,
    refreshCount: () => refreshCount,
    loadSettings: async () => SETTINGS,
    loadSnapshot: async () => snapshotWith(...meetings),
    calendarClient: {
      answer: async (...args) => {
        answers.push(args);
        await answer();
      },
    },
    refresh: async () => {
      refreshCount += 1;
    },
  };
};
const request = (meetingId, answer = 'accepted') => ({ type: CALENDAR_ANSWER_MESSAGE, meetingId, answer });
const quiet = (context) => context.mock.method(console, 'error', () => {});

test('answers the stored meeting and refreshes before it replies', { meta: { verifies: ['S-Q3MEH2'] } }, async () => {
  const deps = dependencies();
  const reply = await answerCalendarRequest(request(INVITE.id), deps);

  assert.deepEqual(reply, { value: null });
  assert.deepEqual(deps.answers, [['me@example.com', INVITE, 'accepted']]);
  assert.equal(deps.refreshCount(), 1);
});

test('addresses only the one occurrence of a series', { meta: { verifies: ['S-2BG5JS'] } }, async () => {
  const deps = dependencies();
  await answerCalendarRequest(request(INVITE.id, 'declined'), deps);

  assert.equal(deps.answers[0][1].id, 'weekly_20261217T093000Z');
});

test('refuses to answer a meeting the user organizes', async (context) => {
  quiet(context);
  const deps = dependencies();
  const reply = await answerCalendarRequest(request(OWN.id), deps);

  assert.match(reply.failure, /cannot be answered/);
  assert.equal(deps.answers.length, 0);
});

test('passes the refusal on and does not refresh', async (context) => {
  quiet(context);
  const deps = dependencies({ answer: async () => { throw new Error('Google Calendar refused the answer (400).'); } });
  const reply = await answerCalendarRequest(request(INVITE.id), deps);

  assert.equal(reply.failure, 'Google Calendar refused the answer (400).');
  assert.equal(deps.refreshCount(), 0);
});

test('accepts only well-formed answer messages', () => {
  assert.equal(isCalendarAnswerRequest(request('x', 'tentative')), true);
  assert.equal(isCalendarAnswerRequest(request('x', 'notAnswered')), false);
  assert.equal(isCalendarAnswerRequest({ type: CALENDAR_ANSWER_MESSAGE, answer: 'accepted' }), false);
});
