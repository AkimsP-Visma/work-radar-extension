# refresh-and-badge design

## How it works
A background service worker owns all fetching. Each refresh asks the configured sources in parallel, assembles a snapshot and writes it to the extension's local storage, then updates the badge. The popup and dashboard never fetch; they read the stored snapshot and listen for it to change, so they update live and work while the worker is asleep. An alarm wakes the worker every 2 minutes.

## Decisions
- **The badge counts only what waits on me.** Open pull requests and assigned Jira issues are a standing backlog; counting them made the badge permanent noise. A review request is the one item another person is blocked on.
- **Only GitHub failures reach the badge.** The badge is fed by GitHub alone, so a Jira outage would be a warning about something the badge does not show.
- **The snapshot is replaced as a whole on every refresh.** One writer produces one value, which the pages only read, so there is no merging or partial state.
- **Each source is loaded and caught on its own.** One source throwing becomes a recorded message on that source instead of failing the refresh.
- **Refreshes are triggered by settings changes.** Saving credentials should show results at once, not after the next alarm.
- **A failing source shows its error, never its last good items.** Old items next to an error would look current and could hide a review request that was since withdrawn or added. The badge follows the same rule: it shows "!" instead of a count it can no longer trust.

## Constraints and limitations
- Two refreshes can overlap, for example an alarm during a manual refresh. The later write wins.
