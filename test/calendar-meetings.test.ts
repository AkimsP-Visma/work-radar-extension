import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readMeetingsOfDay } from '../src/shared/calendar-meetings.ts';

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
const RESPONSE_TEXT = `)]}'\n${fixture('calendar-response.json')}`;
const EXPECTED = JSON.parse(fixture('calendar-expected.json'));
const ZONE = 'Europe/Riga';
const EVENT_LENGTH = 83;

const DAY_MS = 86_400_000;
// None of the tested days has a daylight-saving change, so each is 24 hours long.
const rigaDay = (date, offset = '+02:00') => {
  const startMs = Date.parse(`${date}T00:00:00${offset}`);
  return { startMs, endMs: startMs + DAY_MS };
};

const rigaTime = (iso) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: ZONE, dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso));

const meetingsOn = (date, text = RESPONSE_TEXT, offset) => readMeetingsOfDay(text, rigaDay(date, offset));
const summary = (meetings) => meetings.map(({ title, start }) => ({ title, start: rigaTime(start) }));

// Builds a positional event the way the Calendar endpoint sends it, with only the fields a test needs.
const event = ({ id, title, start, end, zone = ZONE, rules, guests, location, outOfOffice, workingLocation, allDay, organizerName = 'Organizer' }) => {
  const row = Array(EVENT_LENGTH).fill(null);
  row[0] = id;
  row[2] = `https://example.com/${id}`;
  row[5] = title;
  row[7] = location ?? null;
  row[12] = rules ?? null;
  row[20] = guests ?? [];
  row[34] = ['organizer@example.com', organizerName];
  row[35] = allDay ? [Date.parse(start)] : [null, [Date.parse(start)], zone];
  row[36] = allDay ? [Date.parse(end)] : [null, [Date.parse(end)], zone];
  if (outOfOffice) row[61] = [['Away', null, true, true]];
  if (workingLocation) row[61] = [null, null, null, null, null, [[]]];
  return row;
};
const responseWith = (...events) => `)]}'\n${JSON.stringify([['fetcheventrangeaction.ferr', 0, ['token', [['me@example.com', events]]]]])}`;
const guest = (email, response, { isRoom = false, isOrganizer = false, isSelf = false, name = null } = {}) => {
  const row = Array(10).fill(null);
  Object.assign(row, { 0: email, 1: name, 3: isRoom, 5: response, 8: isOrganizer, 9: isSelf });
  return row;
};

for (const date of Object.keys(EXPECTED)) {
  test(`reproduces the official Calendar API meetings for ${date}`, () => {
    assert.deepEqual(summary(meetingsOn(date)), EXPECTED[date]);
  });
}

test('shows a weekly meeting on its weekday, from the occurrence list', { meta: { verifies: ['S-H3P7PD'] } }, () => {
  assert.ok(summary(meetingsOn('2026-12-15')).some(({ title, start }) => title === 'Reserved' && start === '2026-12-15 13:00'));
});

test('shows a moved occurrence at its new time only', { meta: { verifies: ['S-GZ35N3'] } }, () => {
  const starts = summary(meetingsOn('2026-12-17')).filter(({ title }) => title === 'Text 64').map(({ start }) => start);
  assert.deepEqual(starts, ['2026-12-17 09:30']);
});

test('leaves out an occurrence cancelled after a "this and following" split', { meta: { verifies: ['S-W563D9'] } }, () => {
  assert.equal(summary(meetingsOn('2026-12-11')).some(({ title }) => title === 'Text 135'), false);
});

test('keeps the local time of a series expanded from its rule across a daylight-saving change', () => {
  const meetings = summary(meetingsOn('2026-03-31', RESPONSE_TEXT, '+03:00'));
  assert.ok(meetings.some(({ title, start }) => title === 'Text 103' && start === '2026-03-31 11:30'));
});

test('keeps the local time of an occurrence list across a daylight-saving change', () => {
  const meetings = summary(meetingsOn('2026-03-31', RESPONSE_TEXT, '+03:00'));
  assert.ok(meetings.some(({ title, start }) => title === 'Reserved' && start === '2026-03-31 13:00'));
});

test('leaves out a series that ended yesterday', { meta: { verifies: ['S-M8BRRM'] } }, () => {
  const series = event({
    id: 'ended',
    title: 'Daily',
    start: '2026-12-01T09:00:00+02:00',
    end: '2026-12-01T09:30:00+02:00',
    rules: ['RRULE:FREQ=DAILY;UNTIL=20261216T215959Z'],
  });
  assert.deepEqual(meetingsOn('2026-12-17', responseWith(series)), []);
  assert.equal(meetingsOn('2026-12-16', responseWith(series)).length, 1);
});

test('includes a meeting that started yesterday and ends today', { meta: { verifies: ['S-420FQV'] } }, () => {
  const late = event({ id: 'late', title: 'Late', start: '2026-12-16T23:30:00+02:00', end: '2026-12-17T00:30:00+02:00' });
  assert.deepEqual(summary(meetingsOn('2026-12-17', responseWith(late))), [{ title: 'Late', start: '2026-12-16 23:30' }]);
});

test('leaves out an all-day event', { meta: { verifies: ['S-4Q42WW'] } }, () => {
  const allDay = event({ id: 'all', title: 'Holiday', start: '2026-12-17T00:00:00Z', end: '2026-12-18T00:00:00Z', allDay: true });
  assert.deepEqual(meetingsOn('2026-12-17', responseWith(allDay)), []);
});

test('leaves out an out-of-office event', { meta: { verifies: ['S-PCWGEN'] } }, () => {
  const away = event({ id: 'away', title: 'Out of office', start: '2026-12-17T16:00:00+02:00', end: '2026-12-17T18:00:00+02:00', outOfOffice: true });
  assert.deepEqual(meetingsOn('2026-12-17', responseWith(away)), []);
});

test('leaves out a working-location event', { meta: { verifies: ['S-YW7DTT'] } }, () => {
  const home = event({ id: 'home', title: 'Home', start: '2026-12-17T08:00:00+02:00', end: '2026-12-17T17:00:00+02:00', workingLocation: true });
  assert.deepEqual(meetingsOn('2026-12-17', responseWith(home)), []);
});

test('keeps a declined meeting with the response "declined"', { meta: { verifies: ['S-XMYGNA'] } }, () => {
  const meeting = meetingsOn('2026-12-09').find(({ title }) => title === 'Text 38');
  assert.equal(meeting.response, 'declined');
});

test('shows an event without guests as accepted', { meta: { verifies: ['S-90M704'] } }, () => {
  const lunch = event({ id: 'lunch', title: 'Lunch', start: '2026-12-17T12:00:00+02:00', end: '2026-12-17T13:00:00+02:00' });
  const [meeting] = meetingsOn('2026-12-17', responseWith(lunch));
  assert.equal(meeting.response, 'accepted');
});

test('takes the room from a booked room', { meta: { verifies: ['S-9CF8QD'] } }, () => {
  const guests = [guest('me@example.com', 3, { isSelf: true }), guest('room@resource.example.com', 3, { isRoom: true, name: 'Riga 4.2' })];
  const booked = event({ id: 'room', title: 'Sync', start: '2026-12-17T10:00:00+02:00', end: '2026-12-17T10:30:00+02:00', guests });
  assert.equal(meetingsOn('2026-12-17', responseWith(booked))[0].room, 'Riga 4.2');
});

test('takes the room from the location when no room is booked', { meta: { verifies: ['S-NM9K91'] } }, () => {
  const kitchen = event({ id: 'kitchen', title: 'Coffee', start: '2026-12-17T10:00:00+02:00', end: '2026-12-17T10:30:00+02:00', location: 'Office kitchen' });
  assert.equal(meetingsOn('2026-12-17', responseWith(kitchen))[0].room, 'Office kitchen');
});

test('marks an unanswered invitation as "not answered" and answerable', { meta: { verifies: ['S-7XCHSP'] } }, () => {
  const guests = [guest('organizer@example.com', 3, { isOrganizer: true }), guest('me@example.com', 0, { isSelf: true })];
  const invite = event({ id: 'invite', title: 'Planning', start: '2026-12-17T10:00:00+02:00', end: '2026-12-17T10:30:00+02:00', guests });
  const [meeting] = meetingsOn('2026-12-17', responseWith(invite));
  assert.equal(meeting.response, 'notAnswered');
  assert.equal(meeting.canAnswer, true);
});

test('gives no answer to a meeting the user organizes', { meta: { verifies: ['S-QH1J1D'] } }, () => {
  const meeting = meetingsOn('2026-12-10').find(({ title }) => title === 'Text 49');
  assert.equal(meeting.canAnswer, false);
});

test('names an occurrence of a series by its series id and original start', () => {
  const meeting = meetingsOn('2026-12-15').find(({ title }) => title === 'Text 103');
  assert.equal(meeting.id, 'series017_20261215T093000Z');
});

test('carries the Meet address, organizer and event address of a meeting', () => {
  const meeting = meetingsOn('2026-12-15').find(({ title }) => title === 'Text 110');
  assert.equal(meeting.meetUrl, 'https://meet.google.com/aaa-bbbb-034');
  assert.equal(meeting.organizer.email, 'person13@example.com');
  assert.match(meeting.eventUrl, /^https:\/\//);
});

test('reports an error code from Google Calendar', () => {
  const failure = `)]}'\n${JSON.stringify([['fetcheventrangeaction.ferr', 5]])}`;
  assert.throws(() => meetingsOn('2026-12-17', failure), /error code 5/);
});

test('reports an answer that is not the expected shape', () => {
  assert.throws(() => meetingsOn('2026-12-17', '<html></html>'), /not JSON/);
  assert.throws(() => meetingsOn('2026-12-17', '[["other", 0]]'), /unknown shape/);
});

test('takes the organizer name from the guest list when the organizer field has none', () => {
  const guests = [guest('organizer@example.com', 3, { isOrganizer: true, name: 'Olga Organizer' }), guest('me@example.com', 0, { isSelf: true })];
  const invite = event({ id: 'named', title: 'Sync', start: '2026-12-17T10:00:00+02:00', end: '2026-12-17T10:30:00+02:00', guests, organizerName: null });
  assert.deepEqual(meetingsOn('2026-12-17', responseWith(invite))[0].organizer, { email: 'organizer@example.com', name: 'Olga Organizer' });
});
