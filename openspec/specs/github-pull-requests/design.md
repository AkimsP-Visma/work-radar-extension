# github-pull-requests design

## How it works
One request to GitHub's GraphQL endpoint carries two aliased searches, one for review requests and one for authored pull requests, that share one set of fields. The response is turned into plain work items at the boundary, so nothing downstream sees GitHub's payload shape.

## Decisions
- **Everything comes from one GraphQL request.** Review decision, check state, labels and draft flag are all fields of a search result, so no extra request per pull request is needed. The REST search API would need one call per pull request for reviews and another for checks, which multiplies requests on every poll.
- **Check state comes from the latest commit's combined status.** It is the same signal GitHub shows as the green or red mark on a pull request.
- **Label colors are validated before they are kept.** The color is placed into an inline style in the dashboard, so only a plain hex value may pass; anything else becomes "no color".
- **The token is a classic token with the repo scope** (see the setup capability for the reasons).

## Approaches that don't work
- **A fine-grained token.** GitHub documents that fine-grained tokens cannot call the Checks API and cannot reach several organizations at once. The check state and the pull requests of more than one organization depend on both.

## Constraints and limitations
- Each list holds at most 50 pull requests and each pull request at most 10 labels. There is no pagination, so anything beyond that is silently absent.
- A source failure discards that source's items for the refresh (see the refresh-and-badge capability).
- Team review requests are not supported. A pull request that only requests a review from a team may or may not appear, depending on how GitHub's review-requested search treats teams; this has not been verified. Support can be added if teams start to be used for reviews.
