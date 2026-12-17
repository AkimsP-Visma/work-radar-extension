import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstUnfinishedIndex, formatMeetingLength, meetingNote, meetingTimeState } from '../src/shared/meeting-time.ts';

const at = (time) => Date.parse(`2026-12-17T${time}:00Z`);
const meeting = (start, end) => ({ start: `2026-12-17T${start}:00Z`, end: `2026-12-17T${end}:00Z` });
const REVIEW = meeting('10:30', '11:00');

test('says how soon a coming meeting starts', () => {
  assert.equal(meetingNote(REVIEW, at('10:18')), 'in 12m');
});

test('says how soon a running meeting ends', () => {
  assert.equal(meetingNote(REVIEW, at('10:40')), 'ends in 20m');
});

test('says nothing after a meeting ended', () => {
  assert.equal(meetingNote(REVIEW, at('11:00')), '');
});

test('counts hours for a meeting later in the day', () => {
  assert.equal(meetingNote(meeting('15:30', '16:00'), at('13:10')), 'in 2h 20m');
});

test('names the time state of a meeting', () => {
  assert.equal(meetingTimeState(REVIEW, at('11:05')), 'ended');
  assert.equal(meetingTimeState(REVIEW, at('10:45')), 'running');
  assert.equal(meetingTimeState(REVIEW, at('10:20')), 'coming');
});

test('marks a meeting that starts in 4 minutes as starting soon', () => {
  assert.equal(meetingTimeState(REVIEW, at('10:26')), 'soon');
});

test('changes from coming to running when the start passes, with no new data', () => {
  assert.equal(meetingTimeState(REVIEW, at('10:29')), 'soon');
  assert.equal(meetingTimeState(REVIEW, at('10:30')), 'running');
});

test('finds the earliest meeting that has not ended', () => {
  const day = [meeting('09:00', '09:30'), meeting('10:00', '10:30'), meeting('13:00', '14:00'), meeting('15:00', '15:30')];
  assert.equal(firstUnfinishedIndex(day, at('13:10')), 2);
  assert.equal(firstUnfinishedIndex(day, at('16:00')), -1);
});

test('states the length of a meeting', () => {
  assert.equal(formatMeetingLength(meeting('11:30', '11:45')), '15m');
  assert.equal(formatMeetingLength(meeting('13:00', '14:30')), '1h 30m');
});
