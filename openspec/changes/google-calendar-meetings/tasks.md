## 1. Spikes (before the main work)

- [x] 1.1 Find the request the Calendar page sends to answer an invitation (accept, maybe, decline for one occurrence) and whether it needs an anti-forgery token; record the result in `specs/google-calendar/design.md`, and if it cannot be used safely, change the answer requirements to "Answer in Google Calendar"
- [x] 1.2 Find how a cancelled occurrence of a series appears in the `fetcheventrange` response, with a real cancelled occurrence, and record it in the design
- [x] 1.3 Confirm that a request from the extension's background worker carries the Google session cookie, and that a signed-out profile is redirected away from `calendar.google.com`

## 2. Calendar source (background)

- [x] 2.1 Add `https://calendar.google.com/*` to `host_permissions` in `public/manifest.json`
- [x] 2.2 Add the meeting types (title, start, end, room, Meet address, organizer, description, response, event address, can answer) and the calendar failure to the snapshot types
- [x] 2.3 Read the client build string and server from the Calendar page, keep them in storage, and read them again after a `fetcheventrangeaction.ferr` answer
- [x] 2.4 Send the `fetcheventrange` request for the current local day and detect a missing sign-in from the response address
- [x] 2.5 Map the positional events to meetings with the field map in the design, as pure functions with unit tests against a redacted sample response
- [x] 2.6 Drop all-day, out-of-office and working-location events
- [x] 2.7 Expand recurring series for today segment by segment (series cut at its first segment start, segment events from their occurrence lists, `RRULE` with the `rrule` dependency only where a list is missing, changed occurrences replacing their original slots), with unit tests from redacted real responses (weekly, moved, cancelled in a segment, ended series, daylight-saving change, meeting across midnight)
- [x] 2.8 Add the calendar as a third source in the refresh, caught on its own, skipped when turned off or when the Jira email is empty, and kept out of the badge
- [ ] 2.9 Answer an invitation from the background worker on a message from the dashboard (`sync.sync` with `secid` and the captured operation template, current response as the old value), then refresh; test it once on a single event, not only on an occurrence of a series

## 3. Settings

- [x] 3.1 Add the "Show today's Google Calendar meetings" switch, on by default, with its explanation, saved with the other settings and starting a refresh

## 4. Dashboard

- [x] 4.1 Add a shared clock that ticks once a minute
- [x] 4.2 Add the meeting card: time, title, room, "in" or "ends in" note, Join button that opens a new window, time accent colors and response fills in both themes
- [x] 4.3 Add the strip: full width above the columns, sideways scroll, first scroll to the earliest meeting that has not ended, scroll kept on later snapshots, "No meetings today."
- [x] 4.4 Add the third column at 2400 px and wider, and hide the strip there
- [x] 4.5 Add the answer buttons on unanswered cards and their failure message
- [x] 4.6 Add the details overlay: organizer, description as text with links, Join, "Open in Google Calendar", answer buttons, close with Escape, button or click outside
- [x] 4.7 Show the calendar failure in the strip or column, with "Open Google Calendar" for a missing sign-in

## 5. Release and docs

- [x] 5.1 Add meetings in every time state and response to `docs/preview/sample-data.ts`, run `npm run screenshots`, look at the pictures
- [x] 5.2 Add any new source folder to the release workflow `paths` list
- [x] 5.3 Bump the version with `npm version <next minor> --no-git-tag-version`
- [ ] 5.4 Run the tests and the build, reload the extension and verify the strip, the column, Join, an answer and the signed-out message in Chrome
