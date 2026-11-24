# platform-conventions design

## How it works
The two hosts are the extension's permission boundary: the browser lets it call only the hosts it declares, so the fixed-host rule is enforced by the browser as well as by the code. Pages are built with a framework that escapes text by default, and no page inserts external text as markup.

## Decisions
- **Hosts are constants, not settings.** A configurable Jira address would need a configurable permission and a prompt for it. One site keeps the permission list short.
- **Everything stays in local extension storage.** It is the only place both the background worker and the pages can read, and it never leaves the machine. Browser sync storage would copy credentials to other devices, so it is not used.
- **Pages share one color palette defined by CSS variables.** Light and dark values are declared once, so a page cannot drift from the theme.

## Constraints and limitations
- Local extension storage is not encrypted. Anyone with access to the user's browser profile can read the saved tokens.
