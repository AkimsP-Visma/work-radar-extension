# notifications design

## How it works
After storing a snapshot and updating the badge, the background worker compares the items that wait on the user with the ids remembered from the last successful refresh. A pure planning step returns the items to announce and the ids to remember; the worker then stores the ids and shows the notifications.

## Decisions
- **What counts as waiting is the badge's definition.** Notifications use the same waiting items as the badge count, so a notification always matches a number the user can see.
- **The ids are remembered in local storage, not in memory.** The service worker is stopped and restarted by the browser, so memory would forget the baseline and announce everything again.
- **The first refresh and failed refreshes only establish or keep the baseline.** A failed source has empty sections, so comparing against it would announce the whole backlog on recovery, and the first refresh has nothing to compare with.
- **A refresh with a failure leaves the remembered ids untouched.** The next successful refresh is compared with the last trustworthy state.
- **Ids are stored before notifications are shown.** A crash in between loses a notification but never repeats one.
- **The notification id is the item's URL.** A click then needs no lookup that would not survive a worker restart. The summary uses a fixed id.
- **Bursts collapse into one notification.** After a long gap or a token fix a pile of single notifications would bury the others.

## Constraints and limitations
- The notification needs the `notifications` permission and an icon, which the extension ships.
- Item titles, which can contain customer data, appear in the operating system's notification center.
