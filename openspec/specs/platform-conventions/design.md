# platform-conventions design

## How it works
The two hosts are the extension's permission boundary: the browser lets it call only the hosts it declares, so the fixed-host rule is enforced by the browser as well as by the code. Pages are built with a framework that escapes text by default, and no page inserts external text as markup.

## Decisions
- **Hosts are constants, not settings.** A configurable Jira address would need a configurable permission and a prompt for it. One site keeps the permission list short.
- **Everything stays in local extension storage.** It is the only place both the background worker and the pages can read, and it never leaves the machine. Browser sync storage would copy credentials to other devices, so it is not used.
- **Pages share one color palette defined by CSS variables.** Light and dark values are declared once, so a page cannot drift from the theme.
- **The radar is one shared component with CSS-only animation.** The popup and dashboard mount the same backdrop, switched by one flag derived from the same definition of what waits on the user that drives the badge. It is a fixed, low-opacity layer behind the content, faded toward its edges, so text contrast is unaffected. The dashboard centers the radar; the popup keeps it off-center toward the top right, which suits its small size. It ignores the reduced-motion preference on purpose: the owner runs with system animations off and still wants it, and it is too faint to distract.

- **The sweep's phase is the current time modulo its period.** The animation stays a CSS rotation; a negative start delay, computed once when the sweep is created, places it at that phase. Every view derives the same angle from the same clock, so nothing has to be shared between pages. The sweep is recreated when the period changes, because changing the duration of a running animation would make it jump.

## Constraints and limitations
- A page left open while the machine sleeps keeps its own animation clock, so its sweep can drift from a freshly opened view until it is next recreated.
- Local extension storage is not encrypted. Anyone with access to the user's browser profile can read the saved tokens.
