# dashboard design

## How it works
The dashboard is a page of the extension built from small components: a page that groups sections by source, and a card that renders one item. It holds no data of its own; it reads the stored snapshot through a shared state and re-renders when it changes.

## Decisions
- **The two columns come from a CSS grid with automatic columns.** Each column needs at least 560 px, so two fit side by side on a wide screen and one stacks under the other on a narrow one, with no script measuring the window.
- **Columns are grouped by source, not by importance.** The user asked for GitHub on one side and Jira on the other, so each section declares which source it belongs to.
- **Label chips are a tint, not a copy of GitHub's chip.** A fixed light-on-dark or dark-on-light text color cannot stay readable on every GitHub color in both themes. A border and a faint background tint of the label color with the theme's own text color stays readable everywhere.
- **Ages are computed when rendered.** The snapshot stores timestamps, so an age is never stored and cannot go stale.

## Constraints and limitations
- The age shown in the header and on cards is computed at render time and does not tick while the page stays open; it moves on the next snapshot.
