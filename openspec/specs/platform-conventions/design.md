# platform-conventions design

## How it works
The two hosts are the extension's permission boundary: the browser lets it call only the hosts it declares, so the fixed-host rule is enforced by the browser as well as by the code. Pages are built with a framework that escapes text by default, and no page inserts external text as markup.

## Decisions
- **Hosts are constants, not settings.** A configurable Jira address would need a configurable permission and a prompt for it. One site keeps the permission list short.
- **Everything stays in local extension storage.** It is the only place both the background worker and the pages can read, and it never leaves the machine. Browser sync storage would copy credentials to other devices, so it is not used.
- **Pages share one color palette defined by CSS variables.** Light and dark values are declared once, so a page cannot drift from the theme.
- **The radar is one shared component with CSS-only animation.** The popup and dashboard mount the same backdrop, switched by one flag derived from the same definition of what waits on the user that drives the badge. It is a fixed, low-opacity layer behind the content, faded toward its edges, so text contrast is unaffected. The dashboard centers the radar; the popup keeps it off-center toward the top right, which suits its small size. It ignores the reduced-motion preference on purpose: the owner runs with system animations off and still wants it, and it is too faint to distract.

- **The sweep's phase is the current time modulo its period.** The animation stays a CSS rotation; a negative start delay, computed once when the sweep is created, places it at that phase. Every view derives the same angle from the same clock, so nothing has to be shared between pages. The sweep is recreated when the period changes, because changing the duration of a running animation would make it jump.

- **Tokens are sealed with AES-GCM through the browser's own crypto, with no library.** A random 256-bit key is made on the first save and kept in local storage, apart from the sealed tokens; each token gets a fresh random IV. The goal is narrow: commodity malware that scans a profile for token patterns or for a stored name containing "token" finds neither. Names are neutral for the same reason.
- **Only the background worker opens tokens, and only right before a call.** Nothing is cached in a page or a global. Pages that need to act with a token, such as moving a Jira issue, send a request to the worker, which replies with the result and never the token.
- **The sealing key is created behind one shared pending step.** Two tokens saved at once would otherwise each create a key and leave one token sealed with a key that was overwritten.
- **Access to local storage is limited to the extension's own pages and worker.** This is the browser default; the worker sets it explicitly so a later content script could not read the key or the sealed tokens.

- **Cookies go only to Google Calendar.** Its requests use the browser's Google session, because Visma's Workspace blocks OAuth app registration. GitHub and Jira requests carry only their tokens, so a Jira sign-in cookie can never stand in for a wrong token. The google-calendar design describes the calendar requests.

## Approaches that don't work
- **A key written into the source.** The package is readable by anyone who has the extension, so it would protect nothing.
- **A passphrase typed by the user.** The worker refreshes unattended every few minutes and cannot ask for one.

## Constraints and limitations
- A page left open while the machine sleeps keeps its own animation clock, so its sweep can drift from a freshly opened view until it is next recreated.
- The key sits in the same storage as the sealed tokens. Anyone who can read the whole browser profile, or the worker's memory while it runs, can still recover the tokens. Sealing defeats pattern scans, not a targeted attacker.
- After an update from a version that kept tokens in plain text, the old values are deleted, but the browser's database files may keep the deleted text until they are next compacted.
