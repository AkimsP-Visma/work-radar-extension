# jira-issues design

## How it works
A small client sends read-only search requests to the Jira Cloud REST API with Basic credentials and maps each returned issue into the same kind of work item the GitHub side produces. The site address is a constant, so one extension talks to one Jira site.

## Decisions
- **REST version 2.** For the fields shown, version 2 and version 3 return the same data. Version 3 only changes how descriptions and comments are delivered, as a nested document format that would need rendering. Switching later is a change of the URL prefix.
- **The search endpoint is `search/jql`.** It is the search endpoint Jira Cloud offers today; the older plain `search` endpoint has been retired.
- **Redirects are not followed.** The site sits behind single sign-on, and a wrong address or token ends in a sign-in page. Following it would return HTML that looks like a success, so a redirect is reported as a configuration problem instead.
- **A normal Atlassian API token is used.** It acts with the permissions of the account. No documented link can pre-select scopes for a scoped token, so the setup guidance sends the user to the plain token page.
- **The filter is the user's own query.** It is not parsed or validated by the extension, so an invalid query surfaces as a rejected request.

## Constraints and limitations
- Each list holds at most 100 issues from a single page of results, with no pagination.
- Only the fixed Visma Horizon site is supported.
