# refresh-and-badge design

## How it works
A background service worker owns all fetching. Each refresh asks the configured sources in parallel, assembles a snapshot and writes it to the extension's local storage, then updates the badge. The popup and dashboard never fetch; they read the stored snapshot and listen for it to change, so they update live and work while the worker is asleep. An alarm wakes the worker every 2 minutes.

## Decisions
- **The badge counts only what waits on me.** Open pull requests and assigned Jira issues are a standing backlog; counting them made the badge permanent noise. A review request blocks another person, and an issue in "Test NOK" has been sent backwards and must be taken back into progress, so those two are the items that need an action.
- **Which Jira statuses count is a flag in the status table of the dashboard.** The order, the color and the badge flag of a status live in one place, so making another status count, for example "Awaiting Support", is a one-word change.
- **Only the assigned section counts.** The filter section is the user's own query and can overlap the assigned one, so counting it would count an issue twice.
- **Any failure turns the badge into "!".** Both sources feed the count, so after one failed the number would silently leave out part of what waits. The "!" says that the dashboard has the details.
- **"Waiting on me" is defined once and feeds the badge count, the tooltip and the notifications.** Each waiting item carries its reason, so the three outputs cannot disagree about what counts. The tooltip reuses the failure messages the snapshot already holds, so the cause of a "!" is one hover away.
- **The snapshot is replaced as a whole on every refresh.** One writer produces one value, which the pages only read, so there is no merging or partial state.
- **Each source is loaded and caught on its own.** One source throwing becomes a recorded message on that source instead of failing the refresh.
- **Refreshes are triggered by settings changes.** Saving credentials should show results at once, not after the next alarm.
- **A failing source shows its error, never its last good items.** Old items next to an error would look current and could hide a review request that was since withdrawn or added. The badge follows the same rule: it shows "!" instead of a count it can no longer trust.

- **The calendar has its own field in the snapshot, not an entry in the failures.** The badge, its tooltip, the popup and the notifications read the failures and the waiting items, so a calendar kept apart cannot change any of them. A missing Google sign-in is common and says nothing about GitHub or Jira.

## Constraints and limitations
- Two refreshes can overlap, for example an alarm during a manual refresh. The later write wins.
