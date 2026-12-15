# dashboard design

## How it works
The dashboard is a page of the extension built from small components: a page that groups sections by source, and a card that renders one item. It holds no data of its own; it reads the stored snapshot through a shared state and re-renders when it changes.

## Decisions
- **The two columns come from a CSS grid with automatic columns.** Each column needs at least 560 px, so two fit side by side on a wide screen and one stacks under the other on a narrow one, with no script measuring the window.
- **A section can declare that it is hidden while empty.** "Assigned to me" and "Jira: my filter" are often empty (the filter is optional), so an empty block would only take room. The flag sits in the same table that lists the sections, so the dashboard and the popup follow one rule. A snapshot stored before the section existed has no list for it and is treated as empty.
- **Columns are grouped by source, not by importance.** The user asked for GitHub on one side and Jira on the other, so each section declares which source it belongs to.
- **Label chips are a tint, not a copy of GitHub's chip.** A fixed light-on-dark or dark-on-light text color cannot stay readable on every GitHub color in both themes. A border and a faint background tint of the label color with the theme's own text color stays readable everywhere.
- **Jira issues are grouped when rendered, from a flat list.** The stored snapshot keeps each Jira section as the list the query returned, so the order the user's own filter defines survives inside each group, and grouping can change without touching what is stored.
- **The group order follows the development cycle.** "Test NOK" is listed before "In Progress" because it moves a ticket backwards: the ticket has to be taken back into "In Progress", so it sits just ahead of the status it returns to.
- **One table holds the workflow order and the colors.** Position in the table is the order and the color sits next to the name, so the two cannot drift apart when a status is added.
- **Statuses match ignoring letter case, and unknown ones go last.** Status names are editable in Jira. A renamed or new status still appears, in a neutral color after the known groups, instead of disappearing.
- **Colors follow the workflow.** Early statuses are cool greys and purples, work in progress is blue, review is cyan and teal, testing is lime and yellow, "Test NOK" is red and "PO ACCEPTANCE" is green. The chips use the same tint treatment as labels, so they stay readable in both themes.
- **Collapsed statuses are stored as one list of status names, shared by both Jira sections.** The state belongs to the status, not to a section, so one list in the browser's local storage serves both and they cannot disagree. The names are stored lowercased to match statuses ignoring letter case. A collapsed group that has no issues right now stays remembered, so it is still collapsed when issues return.
- **The dashboard owns the collapsed state and hands it to both sections.** Two independent copies would show a stale group until the next reload.
- **The card asks the background worker to move the issue, and then asks for a refresh.** The worker holds the Jira token, so the page never does. The dashboard does not edit its stored snapshot after a move; the background refresh is the only writer of it, so the card appears in its new group only once Jira has confirmed the state. The allowed moves are fetched when the control is opened, because they depend on the issue's current status and on the user's permissions.
- **The version shown is the manifest version, not the build time.** A released build's version ends in the release workflow's run number, which is also the name of its release tag, so the label can link straight to that release's notes. The build time stays on Chrome's extension card. A local build has no fourth part and no release, so its link goes to the list of releases. The popup shows the same label from the same component.
- **Ages are computed when rendered.** The snapshot stores timestamps, so an age is never stored and cannot go stale.

## Constraints and limitations
- The thirteen workflow statuses are fixed in the extension. A status added to the Jira workflow shows up in a neutral color after the known groups until it is added to the table.
- The age shown in the header and on cards is computed at render time and does not tick while the page stays open; it moves on the next snapshot.
