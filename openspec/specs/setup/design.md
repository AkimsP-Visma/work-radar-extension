# setup design

## How it works
One rule decides whether a source counts as configured. The background refresh uses it to decide whether to contact a source, and the notice uses it to decide what to warn about, so the two cannot disagree. The notice reads the saved settings and which tokens exist, and updates when either changes.

## Decisions
- **The GitHub link opens a classic token page with the repo scope prefilled.** The prefill for classic tokens is a long-standing feature that GitHub's own changelog calls a hidden feature, but it is not in the current documentation, so the page should be checked when the link is followed. A classic token works across organizations and lets check state be read.
- **The Jira link is the plain token page.** No documented parameters prefill name or scopes there.
- **The repo scope is broader than needed.** Classic tokens have no read-only scope for private repositories. The token also allows writing, so it should be revoked when the extension is no longer used.
- **A saved token is never read back into a page.** The settings page learns only whether a token exists, so an empty field means "keep" and a typed value means "replace". The notice reads the same presence, not the token, so no page other than the background worker ever opens one.
- **Tokens are sealed, not shown.** How they are sealed and what that does and does not protect against is described in platform-conventions.

## Approaches that don't work
- **A link to a fine-grained token with permissions prefilled.** GitHub documents the parameters, but fine-grained tokens cannot call the Checks API or span several organizations (see github-pull-requests).
