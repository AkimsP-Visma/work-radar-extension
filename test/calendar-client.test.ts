import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCalendarClient, SignedOutError } from '../src/shared/calendar-client.ts';

const RESPONSE_TEXT = `)]}'\n${readFileSync(new URL('./fixtures/calendar-response.json', import.meta.url), 'utf8')}`;
const PAGE_URL = 'https://calendar.google.com/calendar/u/0/r';
const SECID = 'A'.repeat(27);
const PAGE_HTML = `<script>var c=[null,"calendar.web_20261215.03_p1",1,"x","${SECID}",null,"prod-04-eu.web"]</script>`;
// The shape of the page from 2026-12-16: the build only in a meta tag, and secid a token, a colon and a time in
// milliseconds.
const NEWER_SECID = `${'D'.repeat(28)}:1797843135555`;
const newerPageHtml = (fieldBeforeServer) =>
  '<meta name="build-label" content="calendar.web_20261216.17_p0"><script>var c=[null,"20261221",null,20000,3000,' +
  `"${'C'.repeat(27)}",null,null,null,0,null,null,null,null,null,null,null,"${fieldBeforeServer}",null,"prod-00-eu.web",` +
  '"(GMT+02:00) Eastern European Time - Riga"]</script>';
const NEWER_PAGE_HTML = newerPageHtml(NEWER_SECID);
const PAGE_WITHOUT_SECID_HTML = newerPageHtml('Europe/Riga');
const STORED = { build: 'calendar.web_20260101.01_p0', server: 'prod-01-eu.web', secid: 'B'.repeat(27) };
const DAY = { startMs: Date.parse('2026-12-15T00:00:00+02:00'), endMs: Date.parse('2026-12-16T00:00:00+02:00') };
const SIGN_IN_URL = 'https://accounts.google.com/v3/signin/identifier';

const respond = (body, url, status = 200) => {
  const response = new Response(body, { status });
  Object.defineProperty(response, 'url', { value: url });
  return response;
};
const failureCode = (code) => `)]}'\n${JSON.stringify([['fetcheventrangeaction.ferr', code]])}`;

const memoryStore = (initial = null) => {
  const saved = [];
  let current = initial;
  return {
    saved,
    load: async () => current,
    save: async (config) => {
      current = config;
      saved.push(config);
    },
  };
};

// Answers each address with the next queued response for it, and records every request.
const scriptedFetch = (script) => {
  const calls = [];
  const fetchFn = async (url, options) => {
    calls.push({ url, options, form: options.body ? new URLSearchParams(options.body) : null });
    const next = script[url].shift();
    if (!next) throw new Error(`Unexpected request to ${url}`);
    return next();
  };
  return { fetchFn, calls };
};

const EVENT_RANGE = 'https://calendar.google.com/calendar/u/0/sync.fetcheventrange';
const SYNC = 'https://calendar.google.com/calendar/u/0/sync.sync';

test('reads the client build and secid from the Calendar page when none is stored', async () => {
  const store = memoryStore();
  const { fetchFn, calls } = scriptedFetch({
    [PAGE_URL]: [() => respond(PAGE_HTML, PAGE_URL)],
    [EVENT_RANGE]: [() => respond(RESPONSE_TEXT, EVENT_RANGE)],
  });
  const client = createCalendarClient({ configStore: store, fetchFn });

  const meetings = await client.fetchMeetings('me@example.com', DAY);

  assert.equal(meetings.length, 5);
  assert.deepEqual(store.saved, [{ build: 'calendar.web_20261215.03_p1', server: 'prod-04-eu.web', secid: SECID }]);
  const [[address, range, descriptor, options]] = JSON.parse(calls[1].form.get('f.req'));
  assert.deepEqual(address, ['me@example.com']);
  assert.equal(descriptor[2], 'calendar.web_20261215.03_p1');
  assert.equal(descriptor[10], 'prod-04-eu.web');
  assert.deepEqual(options, [null, 1, 1, 1, 1, null, 0, 1]);
  const fifteenthOfDecember = Date.UTC(2026, 11, 15) / 86_400_000;
  assert.deepEqual(range, [null, null, fifteenthOfDecember - 1, fifteenthOfDecember + 1]);
  assert.equal(calls[1].form.has('secid'), false);
});

test('reads meetings when the Calendar page has no secid where it is expected', { meta: { verifies: ['S-E2H566'] } }, async () => {
  const store = memoryStore();
  const { fetchFn, calls } = scriptedFetch({
    [PAGE_URL]: [() => respond(PAGE_WITHOUT_SECID_HTML, PAGE_URL)],
    [EVENT_RANGE]: [() => respond(RESPONSE_TEXT, EVENT_RANGE)],
  });

  const meetings = await createCalendarClient({ configStore: store, fetchFn }).fetchMeetings('me@example.com', DAY);

  assert.equal(meetings.length, 5);
  assert.deepEqual(store.saved, [{ build: 'calendar.web_20261216.17_p0', server: 'prod-00-eu.web', secid: null }]);
  const [[, , descriptor]] = JSON.parse(calls[1].form.get('f.req'));
  assert.equal(descriptor[2], 'calendar.web_20261216.17_p0');
  assert.equal(descriptor[10], 'prod-00-eu.web');
});

test('answers with a secid of the form token, colon and time', async () => {
  const { fetchFn, calls } = scriptedFetch({
    [PAGE_URL]: [() => respond(NEWER_PAGE_HTML, PAGE_URL)],
    [SYNC]: [() => respond(SYNC_ACCEPTED, SYNC)],
  });
  await createCalendarClient({ configStore: memoryStore(), fetchFn }).answer('me@example.com', MEETING, 'accepted');

  assert.equal(calls.at(-1).form.get('secid'), NEWER_SECID);
});

const PAGE_TIME_MS = 1797843135555;
const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;
const pageWithSecidsElsewhere = (...secids) =>
  `${PAGE_WITHOUT_SECID_HTML}<script>var t=[${secids.map((secid) => `"x","${secid}",7`).join(',')}]</script>`;
const answerFromPage = async (pageHtml, nowMs) => {
  const { fetchFn, calls } = scriptedFetch({
    [PAGE_URL]: [() => respond(pageHtml, PAGE_URL)],
    [SYNC]: [() => respond(SYNC_ACCEPTED, SYNC)],
  });
  const client = createCalendarClient({ configStore: memoryStore(), fetchFn, now: () => nowMs });
  await client.answer('me@example.com', MEETING, 'accepted');
  return calls.at(-1).form.get('secid');
};

test('finds a secid of the form token, colon and a recent time anywhere in the page', async () => {
  const secid = `${'E'.repeat(28)}:${PAGE_TIME_MS}`;

  assert.equal(await answerFromPage(pageWithSecidsElsewhere(secid), PAGE_TIME_MS + 5 * MINUTE_MS), secid);
});

test('does not take a token whose time is more than a day away as the secid', async () => {
  const oldToken = `${'E'.repeat(28)}:${PAGE_TIME_MS - 2 * DAY_MS}`;

  await assert.rejects(answerFromPage(pageWithSecidsElsewhere(oldToken), PAGE_TIME_MS), /no anti-forgery token/);
});

test('does not guess between two tokens with a recent time', async () => {
  const page = pageWithSecidsElsewhere(`${'E'.repeat(28)}:${PAGE_TIME_MS}`, `${'F'.repeat(28)}:${PAGE_TIME_MS}`);

  await assert.rejects(answerFromPage(page, PAGE_TIME_MS), /no anti-forgery token/);
});

test('sends the session cookie to Google Calendar only', async () => {
  const { fetchFn, calls } = scriptedFetch({ [EVENT_RANGE]: [() => respond(RESPONSE_TEXT, EVENT_RANGE)] });
  await createCalendarClient({ configStore: memoryStore(STORED), fetchFn }).fetchMeetings('me@example.com', DAY);

  assert.equal(calls[0].options.credentials, 'include');
  assert.equal(new URL(calls[0].url).host, 'calendar.google.com');
});

test('reads the Calendar page again and retries once when the stored build is refused', async () => {
  const store = memoryStore(STORED);
  const { fetchFn, calls } = scriptedFetch({
    [PAGE_URL]: [() => respond(PAGE_HTML, PAGE_URL)],
    [EVENT_RANGE]: [() => respond(failureCode(3), EVENT_RANGE), () => respond(RESPONSE_TEXT, EVENT_RANGE)],
  });

  const meetings = await createCalendarClient({ configStore: store, fetchFn }).fetchMeetings('me@example.com', DAY);

  assert.equal(meetings.length, 5);
  assert.equal(calls.length, 3);
  assert.equal(store.saved[0].build, 'calendar.web_20261215.03_p1');
});

test('reports a missing sign-in when Google redirects to its sign-in page', { meta: { verifies: ['S-9K6AT0'] } }, async () => {
  const { fetchFn } = scriptedFetch({ [EVENT_RANGE]: [() => respond('<html>', SIGN_IN_URL)] });
  const client = createCalendarClient({ configStore: memoryStore(STORED), fetchFn });

  await assert.rejects(client.fetchMeetings('me@example.com', DAY), SignedOutError);
});

test('reports a missing sign-in when the Calendar page redirects', async () => {
  const { fetchFn } = scriptedFetch({ [PAGE_URL]: [() => respond('<html>', SIGN_IN_URL)] });
  const client = createCalendarClient({ configStore: memoryStore(), fetchFn });

  await assert.rejects(client.fetchMeetings('me@example.com', DAY), SignedOutError);
});

test('reports a Calendar page without a client configuration', async () => {
  const { fetchFn } = scriptedFetch({ [PAGE_URL]: [() => respond('<html></html>', PAGE_URL)] });
  const client = createCalendarClient({ configStore: memoryStore(), fetchFn });

  await assert.rejects(client.fetchMeetings('me@example.com', DAY), /no client configuration/);
});

const SYNC_ACCEPTED = `)]}'\n${JSON.stringify([['syncaction.sr', 0, []]])}`;

// The operation the Calendar page sent for the answer that passed the live test, with its values replaced.
const capturedOperation = ({ id, start, end, zone, from, to, email }) =>
  JSON.parse(
    `[12,null,[[null,[${JSON.stringify(id)},null,null,[[${'null,'.repeat(41)}[[${from},null,"",null,0],[[null,[${start}],"${zone}"],[null,[${end}],"${zone}"],0],[${to},null,"",null,0]]]],0]],${JSON.stringify(email)}],null,null,16]`,
  );

const MEETING = {
  id: 'series017_20261215T093000Z',
  start: '2026-12-15T09:30:00.000Z',
  end: '2026-12-15T09:45:00.000Z',
  timeZone: 'Europe/Riga',
  response: 'notAnswered',
  canAnswer: true,
};

test('answers one occurrence through sync.sync with secid and the captured operation', async () => {
  const { fetchFn, calls } = scriptedFetch({ [SYNC]: [() => respond(SYNC_ACCEPTED, SYNC)] });
  await createCalendarClient({ configStore: memoryStore(STORED), fetchFn }).answer('me@example.com', MEETING, 'accepted');

  assert.equal(calls[0].form.get('secid'), STORED.secid);
  assert.equal(calls[0].options.headers['X-If-No-Redirect'], '1');
  const [[client, token, , , [operation], , , , , requestKind], timeout] = JSON.parse(calls[0].form.get('f.req'));
  assert.equal(client[2], STORED.build);
  assert.equal(token, null);
  assert.deepEqual(requestKind, [[5, 16, null, [1]]]);
  assert.equal(timeout, 20000);
  assert.deepEqual(
    operation,
    capturedOperation({
      id: MEETING.id,
      start: Date.parse(MEETING.start),
      end: Date.parse(MEETING.end),
      zone: 'Europe/Riga',
      from: 0,
      to: 3,
      email: 'me@example.com',
    }),
  );
});

test('reports an answer that Google does not confirm', async () => {
  const unconfirmed = `)]}'\n${JSON.stringify([['syncaction.sr', 3]])}`;
  const { fetchFn } = scriptedFetch({ [SYNC]: [() => respond(unconfirmed, SYNC)] });
  const client = createCalendarClient({ configStore: memoryStore(STORED), fetchFn });

  await assert.rejects(client.answer('me@example.com', MEETING, 'accepted'), /did not confirm/);
});

test('retries an answer once with a fresh secid when Google refuses it', async () => {
  const { fetchFn, calls } = scriptedFetch({
    [PAGE_URL]: [() => respond(PAGE_HTML, PAGE_URL)],
    [SYNC]: [() => respond('', SYNC, 403), () => respond(SYNC_ACCEPTED, SYNC)],
  });
  await createCalendarClient({ configStore: memoryStore(STORED), fetchFn }).answer('me@example.com', MEETING, 'declined');

  assert.equal(calls.at(-1).form.get('secid'), SECID);
});

test('reads the Calendar page for a secid when the stored configuration has none', async () => {
  const { fetchFn, calls } = scriptedFetch({
    [PAGE_URL]: [() => respond(PAGE_HTML, PAGE_URL)],
    [SYNC]: [() => respond(SYNC_ACCEPTED, SYNC)],
  });
  const store = memoryStore({ ...STORED, secid: null });
  await createCalendarClient({ configStore: store, fetchFn }).answer('me@example.com', MEETING, 'accepted');

  assert.equal(calls.at(-1).form.get('secid'), SECID);
});

test('sends no answer when the Calendar page has no secid', { meta: { verifies: ['S-VHD4D4'] } }, async () => {
  const { fetchFn, calls } = scriptedFetch({ [PAGE_URL]: [() => respond(PAGE_WITHOUT_SECID_HTML, PAGE_URL)], [SYNC]: [] });
  const client = createCalendarClient({ configStore: memoryStore({ ...STORED, secid: null }), fetchFn });

  await assert.rejects(client.answer('me@example.com', MEETING, 'accepted'), /no anti-forgery token/);
  assert.equal(calls.filter((call) => call.url === SYNC).length, 0);
});

test('reports an answer that Google refuses twice', { meta: { verifies: ['S-HNDXE1'] } }, async () => {
  const { fetchFn } = scriptedFetch({
    [PAGE_URL]: [() => respond(PAGE_HTML, PAGE_URL)],
    [SYNC]: [() => respond('', SYNC, 400), () => respond('', SYNC, 400)],
  });
  const client = createCalendarClient({ configStore: memoryStore(STORED), fetchFn });

  await assert.rejects(client.answer('me@example.com', MEETING, 'declined'), /refused the answer \(400\)/);
});
