## Why

Meetings are the one part of the working day that Work Radar does not show, so the user still has to switch to Google Calendar to see what is next, where it is and to join it. Visma's Google Workspace blocks OAuth app registration, so the meetings are read the way the Tempo Auto Logger extension reads them: through the user's own signed-in Google session.

## What Changes

- New source: today's Google Calendar meetings, read with the browser's Google session cookie from `calendar.google.com`. No token is stored.
- The dashboard shows today's meetings as cards:
  - in a full-width strip above the GitHub and Jira columns, scrollable sideways, opened so the current and coming meetings are visible;
  - in a third column on the right when the window is at least 2400 px wide.
- A card shows the time, the title, the room, a "starts in" or "ends in" note and a Join button that opens Google Meet in a new window. Past, current and coming meetings have different colors; accepted, not answered, tentative and declined meetings have different fills, in the manner of Google Calendar.
- Activating a card opens an overlay with the description, the organizer, the room and the links.
- Accept, Maybe and Decline buttons answer an invitation from the dashboard.
- When the browser is not signed in to Google, the strip says so and links to Google Calendar.
- A setting turns the calendar on or off.
- The extension contacts a third host, `calendar.google.com`.

Out of scope: all-day events, out-of-office and working-location events, the popup, and notifications before a meeting.

## Capabilities

### New Capabilities
- `google-calendar`: reading today's meetings from the signed-in Google session, which events count as meetings, recurring meetings, the sign-in failure, and answering an invitation.

### Modified Capabilities
- `dashboard`: the meetings strip and the third column, the meeting card, its states and fills, the details overlay.
- `platform-conventions`: the extension also contacts `calendar.google.com`.
- `refresh-and-badge`: the snapshot also holds today's meetings; the calendar does not change the badge.
- `setup`: the settings page has a switch for the calendar.

## Impact

- `public/manifest.json`: host permission for `https://calendar.google.com/*`.
- New background code that reads and answers calendar events; new shared types for meetings in the snapshot.
- Dashboard: new strip, column, card and overlay components; layout of `Dashboard.svelte` changes.
- Options page: calendar switch.
- New dependency for expanding recurrence rules (for example `rrule`).
- `docs/preview/sample-data.ts` and the README screenshots, because the dashboard look changes.
- Risk: the Calendar endpoint is undocumented and can change without notice; the feature then shows an error in the strip.
