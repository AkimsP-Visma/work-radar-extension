# google-calendar design

## How it works
The background worker reads the calendar as a third source on every refresh, next to GitHub and Jira, and stores today's meetings in the snapshot. It sends a form-encoded `POST` to `https://calendar.google.com/calendar/u/0/sync.fetcheventrange` with `credentials: 'include'`, so the browser's Google session cookie authenticates the request. This is the internal endpoint the Calendar web page uses; the Tempo Auto Logger extension reads meetings the same way.

The response starts with `)]}'`, then `[["fetcheventrangeaction.ferr", code, ...]]`. Code `0` is success; any other code (for example `5`, for a calendar address the session cannot read) is a failure. On success `data[0][2][1]` is a list of calendars, each with its events at index 1. Each event is a positional array.

### Request shapes
Verified in probes on 2026-12-17. Every request is a `POST` with `credentials: 'include'`, the header `Content-Type: application/x-www-form-urlencoded;charset=UTF-8` and a `URLSearchParams` body with `cwuik=10` and `hl=en`. The Calendar page also sends `X-If-No-Redirect: 1` and `X-Is-Xhr-Request: 1`; the worker sends them with the answer only, so that a read without a session still ends in Google's redirect to its sign-in page.

- **Client configuration.** `GET https://calendar.google.com/calendar/u/0/r`, then three separate regular expressions on the HTML: the build is the first `calendar\.web_\d{8}\.\d+_p\d+` (the page also has it in `<meta name="build-label">`), the server is the first `prod-\d+-[a-z]+\.web`, and `secid` is the string in `"…",null,"prod-…"`: a token of at least 20 letters, digits, `_` or `-`, optionally followed by `:` and a time in milliseconds. When that finds nothing, `secid` is the one string anywhere in the page of the form `"<token>:<13 digits>"` whose time is within one day of now; with none or more than one, the configuration has no `secid`.
- **Shared parts.** `client = [null, 3, build, null, null, null, null, 1043587353, null, 'WEB', server, 1, null, null, null, 0, null, '2026f', 1, 1, null, 1, 1, null, 1, 1, 1]` and `options = [null, 1, 1, 1, 1, null, 0, 1]`. `1043587353` and `'2026f'` are fixed values copied from the Calendar page. The older descriptor of the Tempo Auto Logger (`898975674`, `'2025b'`, options without the last `1`) also works.
- **Read events.** `POST /calendar/u/0/sync.fetcheventrange` with `f.req = JSON.stringify([[[email], [null, null, dayFrom, dayTo], client, options]])`; no `secid`. `dayFrom` and `dayTo` are whole days since 1970-01-01 UTC, and the range seems inclusive (the page asks `20717..20723` for Monday 21 to Sunday 27 September 2026). The worker asks for the local day with one day on each side and keeps the meetings that overlap the local day.
- **Answer an invitation.** `POST /calendar/u/0/sync.sync` with `f.req = JSON.stringify([[client, null, null, null, [operation], null, null, [], null, [[5, 16, null, [1]]], null, null, null, options], 20000])` and `secid`. A confirmed write answers `[["syncaction.sr",0,...`. The operation is described under Decisions.

A request from the background worker with `credentials: 'include'` carries the Google session cookie, because the manifest has the host permission (verified 2026-12-17). The Calendar page that the worker fetches for the build string is also readable that way.

### Event field map
Verified against real responses on 2026-12-17 (32 events over 8 days, and two responses captured from the Calendar page).

| Index | Content |
|---|---|
| 0 | Event id. A changed occurrence is `<series id>_<original start>`; a segment of a series is `<series id>_R<segment start>` |
| 2 | Address that opens the event in Google Calendar |
| 5 | Title |
| 7 | Location text; equals the room name when a room is booked |
| 12 | Recurrence rules, for example `["RRULE:FREQ=WEEKLY;BYDAY=TU"]`, on a series |
| 13 | Series id, on a changed occurrence and on a segment |
| 20 | Guests: `[address, display name, _, is resource, _, response, ...]`. Index 3 `true` marks a room; index 8 `true` marks the organizer; index 9 `true` marks the user |
| 34 | Organizer: `[address, display name]` |
| 35, 36 | Start and end: `[null, [epoch ms], time zone]` for a timed event, `[epoch ms]` for an all-day event |
| 37 | Original start of a changed occurrence |
| 45 | Google Meet address |
| 55 | On a changed occurrence, the id of the segment it belongs to (`<series id>_R<segment start>`) |
| 57 | Conference details (Meet address, dial-in) |
| 61 | Out-of-office marker (`[[decline message, ...]]`), or working-location marker at index 5 |
| 63 | Recurrence of a series: `[0]` the parsed rule; `[10]`, when present, the occurrences as `[first start in epoch seconds, [[step in seconds, count], ...]]` |
| 64 | `[null, description]` |

Guest response values: 0 not answered, 1 declined, 2 tentative, 3 accepted. Indexes 3 and 4 are the creation and update times, not the start and end.

## Decisions
- **The session cookie, not OAuth or a secret iCal address.** Visma's Workspace blocks OAuth app registration, and the secret iCal address can be turned off by an admin. The user is almost always signed in to Google, because mail and calendar are the company's main tools. The cost is an undocumented endpoint that can change without notice.
- **The client build string is read from the Calendar page, not fixed in code.** `f.req` names the Calendar web client build (`calendar.web_YYYYMMDD.NN_pN`) and a server (`prod-NN-xx.web`). Google releases new builds often, so the worker fetches `https://calendar.google.com/calendar/u/0/r`, reads both strings with a regular expression, and keeps them in storage. It reads them again when a request fails with `fetcheventrangeaction.ferr`, then retries once.
- **The build, the server and `secid` are read separately, and reads never need `secid`.** Each value has its own pattern, so a change in the page around one value cannot hide the others. A read uses only the build and the server, so meetings still show when `secid` is not found; only an answer then fails, with its own message, and nothing is sent. An answer with a stored configuration that has no `secid` reads the page again first.
- **`secid` is found by its position first and by its format second.** Its position before the server name is what the page used for both known formats. Its format, a token, a colon and the time the page was made, is rare enough to find it when the position changes; the time must be close to now so that an old token elsewhere in the page is not taken, and two such tokens give no `secid` instead of a guess. A wrong `secid` costs nothing but a refused answer: `sync.sync` answers 403 and writes nothing.
- **A redirect away from `calendar.google.com` means "not signed in".** Google sends a request without a session to its sign-in page, so the final response address tells the two cases apart without reading the page.
- **The address comes from the Jira email setting.** The request needs the calendar address, and at Visma the Google and Atlassian accounts share it. A separate field would ask for the same value twice.
- **`/u/0/` is the right account.** Personal Google accounts live in separate Chrome profiles with their own extensions, so the profile that runs Work Radar has the work account first.
- **Recurring meetings are expanded in the extension, segment by segment.** A "this and following events" edit splits a series into segments: the series itself, valid until the first segment starts, and one event per later segment, with the id `<series id>_R<segment start>`. A changed occurrence is its own event that names the series, its original start and its segment. The worker builds the occurrences like this:
  1. Collect the segment starts of a series from its segment events and from the segment ids that its changed occurrences name.
  2. Take the series' own occurrences, cut at the first segment start: from the occurrence list at index 63 [10] when it has one, else from its `RRULE`, expanded with the `rrule` library in the series' time zone.
  3. Take each segment event's occurrences from its occurrence list, cut at the next segment start.
  4. A segment that is named but not sent contributes no occurrences of its own.
  5. Replace each occurrence that a changed occurrence names by its original start with the changed occurrence, at its own time.

  A cancelled occurrence is missing from the occurrence lists, and Google sends a segment event only when the segment has occurrences that are not changed ones, so the result has no cancelled occurrences. The steps of an occurrence list keep the local time across daylight-saving changes.
- **Out-of-office, working-location and all-day events are dropped when the response is read.** They are not meetings, and the dashboard never sees them.
- **An answer is a write operation inside `sync.sync`, the request the Calendar page itself uses.** The worker sends a `POST` to `/calendar/u/0/sync.sync` with the same client descriptor, no sync token, the operation list and the page's anti-forgery token `secid` as a form field. `secid` is the string that the Calendar page's client configuration holds just before the server name. Since the page of 2026-12-16 it is a 28-character token, a colon and the time the page was made (42 characters); before, it was a 27-character token alone. The operation is built from a fixed template captured from the page:

  `[12,null,[[null,[<occurrence id>,null,null,[[<41 × null>,[[<current response>,null,"",null,0],[[null,[<start ms>],"<time zone>"],[null,[<end ms>],"<time zone>"],0],[<new response>,null,"",null,0]]]],0]],"<calendar address>"],null,null,16]`

  The occurrence id is `<series id>_<original start as yyyymmddThhmmssZ>` for an occurrence of a series, or the event id of a single event. A test on 2026-12-17 accepted one occurrence of a weekly meeting and changed nothing else: the next occurrence, the time and the other guests stayed as they were (checked with the official Calendar API). The body around the operation is `[[client, null, null, null, [operation], null, null, [], null, [[5,16,null,[1]]], null, null, null, options], 20000]`.
- **The operation is tested against the captured template, not written by hand.** A test fills the template above with its values and compares it with what the worker sends, because one level of nesting off is refused with 400.
- **Requests that carry a cookie go only to `calendar.google.com`.** GitHub and Jira requests keep their own credentials and never include cookies.

## Approaches that don't work
- **Taking the first timestamp in the event as its start.** Indexes 3 and 4 are timestamps too, so a scan for the first one returns the creation time.
- **Reading only the events whose start is in the requested range.** A series appears with the start of its first occurrence, often years ago, so this drops every recurring meeting.
- **Expanding a series' `RRULE` up to its end.** After a "this and following events" edit, the rule of the series still runs to the end of the whole series, and no exclusion marks a cancelled occurrence. A weekly meeting with two cancelled Fridays showed both when expanded this way; cutting the series at its first segment start shows neither.
- **`sync.sync` without `secid`.** The server answers 403 (error code 7).
- **One regular expression for the build, `secid` and the server together, with a fixed `secid` length.** When the page of 2026-12-16 added `:` and a time to `secid`, the expression found nothing, and no meetings could be read, although a read needs no `secid`.
- **An operation whose response triple sits one nesting level off.** The server answers 400 (error code 3) and writes nothing.
- **A fixed client build string.** The string from April 2026 is older than many Calendar releases; the endpoint can refuse an outdated client.

## Constraints and limitations
- The field positions are not documented. A Calendar release can move them; the refresh then reports "Google Calendar could not be read." instead of showing wrong meetings.
- The Calendar page of 2026-12-16 sends answers with another client id (`1046751883`) and another request kind (`[[4, 60, null, [1]]]`) than the fixed values here. Reads still work with the fixed values; answers with them are not verified against that page.
- An answer can notify the organizer, depending on the organizer's settings, the same way an answer in Google Calendar does.
- Answers are verified for an occurrence of a series only; an answer to a single event uses the same template with the event id and is not tested yet.
- The segment rule is verified against the official Calendar API for the 10 meeting series of one 8-day sample (2026-12-09 to 2026-12-18), including a cancelled occurrence. A case that sample does not contain, such as a segment with its own changed rule and no occurrence list, can still differ.

