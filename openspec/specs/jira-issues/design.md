# jira-issues design

## How it works
A small client sends search requests to the Jira Cloud REST API with Basic credentials and maps each returned issue into the same kind of work item the GitHub side produces. The same client reads an issue's allowed transitions and posts the chosen one. The site address is a constant, so one extension talks to one Jira site.

## Decisions
- **REST version 2.** For the fields shown, version 2 and version 3 return the same data. Version 3 only changes how descriptions and comments are delivered, as a nested document format that would need rendering. Switching later is a change of the URL prefix.
- **The search endpoint is `search/jql`.** It is the search endpoint Jira Cloud offers today; the older plain `search` endpoint has been retired.
- **Redirects are not followed.** The site sits behind single sign-on, and a wrong address or token ends in a sign-in page. Following it would return HTML that looks like a success, so a redirect is reported as a configuration problem instead.
- **Requests carry no cookies.** With the user's browser session attached, Jira authenticates the session and lets the request through even when the Basic credentials are wrong, so a wrong token would look valid and a stale one would only fail after the session ended. Omitting credentials makes the API token the only way in.
- **A normal Atlassian API token is used.** It acts with the permissions of the account. No documented link can pre-select scopes for a scoped token, so the setup guidance sends the user to the plain token page.
- **A status change is a transition, not a field edit.** Jira only lets an issue move along transitions its workflow defines, so the allowed list is read from Jira for that issue each time and never guessed from the status names the extension knows. Only the transition id is sent, so a transition that needs extra fields is refused by Jira and the refusal is shown.
- **The move request carries the no-check token header.** Jira Cloud rejects browser-origin POSTs without it, because of its cross-site request check.
- **The filter is the user's own query.** It is not parsed or validated by the extension, so an invalid query surfaces as a rejected request.
- **The Flagged field is found by name.** Its id differs between Jira sites, so one field-list request finds the field called Flagged and the id is remembered for the client's lifetime. The searches then ask for that field, and a flagged issue carries a non-empty array in it. A failed lookup is logged and only hides the flag.

## Constraints and limitations
- Each list holds at most 100 issues from a single page of results, with no pagination.
- Only the fixed Visma Horizon site is supported.
