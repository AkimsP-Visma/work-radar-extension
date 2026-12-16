# github-pull-requests Specification

## Purpose
Defines which GitHub pull requests Work Radar fetches for the token's owner and what it records about each one, so the badge, popup and dashboard can show them.

## Requirements

### Requirement: Fetch open pull requests awaiting my review
The extension SHALL fetch the open, non-archived pull requests that request a review from the token's owner, at most 50.

#### Scenario: Review requested
ID: S-YZPBWT
- **WHEN** an open pull request requests a review from the token's owner
- **THEN** it is part of the "awaiting my review" list

#### Scenario: Pull request is closed or merged
ID: S-EHPCC3
- **WHEN** a pull request that requested a review is closed or merged
- **THEN** it is not part of the list

#### Scenario: Repository is archived
ID: S-XJB4DH
- **WHEN** a pull request lives in an archived repository
- **THEN** it is not part of the list

### Requirement: Fetch my own open pull requests
The extension SHALL fetch the open, non-archived pull requests authored by the token's owner, drafts included, at most 50.

#### Scenario: Draft pull request
ID: S-89AEXR
- **WHEN** the token's owner has an open draft pull request
- **THEN** it is part of the "my open pull requests" list and is marked as a draft

### Requirement: Fetch the pull requests assigned to me
The extension SHALL fetch the open, non-archived pull requests assigned to the token's owner, drafts included, at most 50.

#### Scenario: Assigned pull request
ID: S-XVPT1K
- **WHEN** an open pull request is assigned to the token's owner
- **THEN** it is part of the "assigned to me" list

#### Scenario: Assigned pull request is merged
ID: S-ZEVJTR
- **WHEN** a pull request assigned to the token's owner is closed or merged
- **THEN** it is not part of the list

#### Scenario: Also authored or review-requested
ID: S-WTKEQ8
- **WHEN** a pull request is assigned to the token's owner and also authored by them
- **THEN** it is part of both lists

### Requirement: Record details of each pull request
For every pull request the extension SHALL record its title, link, repository as owner/name, number, author login, created time, updated time, draft flag, review status, merge conflict flag, check state and labels.

#### Scenario: Changes requested
ID: S-8MT1CJ
- **WHEN** at least one reviewer's latest approving or rejecting review requests changes
- **THEN** the review status is recorded as changes requested, even while other reviewers are still asked or have approved

#### Scenario: Review pending
ID: S-15YKA8
- **WHEN** at least one reviewer or team is still asked to review and no latest review requests changes
- **THEN** the review status is recorded as pending

#### Scenario: Approved
ID: S-3DJNG3
- **WHEN** nobody is still asked to review, at least one reviewer approved and none requests changes
- **THEN** the review status is recorded as approved

#### Scenario: No review activity
ID: S-YMVEEC
- **WHEN** nobody reviewed the pull request and nobody is asked to
- **THEN** the review status is recorded as none

#### Scenario: Merge conflicts
ID: S-VT6886
- **WHEN** GitHub reports that the pull request cannot be merged because of conflicts
- **THEN** the merge conflict flag is recorded as set

#### Scenario: No known conflicts
ID: S-GADMJJ
- **WHEN** GitHub reports the pull request as mergeable or has not yet worked it out
- **THEN** the merge conflict flag is recorded as not set

#### Scenario: Check state of the latest commit
ID: S-D3J2Y2
- **WHEN** the latest commit of a pull request has a combined check state of success, failure, error, pending or expected
- **THEN** that state is recorded

#### Scenario: No checks
ID: S-7W4BFT
- **WHEN** the latest commit has no checks
- **THEN** the check state is recorded as none

#### Scenario: Deleted author
ID: S-ESS201
- **WHEN** the author's account no longer exists
- **THEN** the author is recorded as "ghost"

### Requirement: Count the pull requests that mention a Jira issue
For each Jira issue key, the extension SHALL count the pull requests whose title contains that key, as open, draft and merged, and SHALL also count how many of the open ones are approved. A draft is an open pull request marked as a draft and is not also counted as open. An open pull request is approved when it is approved, its checks passed and it has no merge conflicts. A pull request closed without merging SHALL NOT be counted.

#### Scenario: Mixed states
ID: S-09PXRJ
- **WHEN** four pull requests mention "ABC-1": two open, one open draft and one merged
- **THEN** ABC-1 has 2 open, 1 draft and 1 merged

#### Scenario: Closed without merge
ID: S-N5GBJ1
- **WHEN** a pull request mentioning "ABC-1" was closed without merging
- **THEN** it is in none of the counts

#### Scenario: Approved among the open
ID: S-5JKJCA
- **WHEN** three open pull requests mention "ABC-1": one approved with passing checks, one approved with failing checks and one with a review pending
- **THEN** ABC-1 has 3 open pull requests of which 1 is approved

#### Scenario: Key mentioned only as part of another key
ID: S-29J18G
- **WHEN** a pull request mentions "ABC-12" and the issue is "ABC-1"
- **THEN** it is not counted for ABC-1

#### Scenario: Counting fails
ID: S-5SCTR9
- **WHEN** GitHub rejects the counting request
- **THEN** the rest of the refresh still succeeds and no counts are shown

### Requirement: Record label colors
Each label SHALL be recorded with its name and the color GitHub assigns it, as a lowercase `#rrggbb` value, and SHALL be limited to the first 10 labels of a pull request.

#### Scenario: Valid color
ID: S-3Z3AFP
- **WHEN** GitHub reports a label color of `E99695`
- **THEN** the recorded color is `#e99695`

#### Scenario: Color that is not a six digit hex value
ID: S-25J6M0
- **WHEN** a label color is anything other than six hexadecimal digits
- **THEN** the label is recorded without a color

### Requirement: Ignore results that are not pull requests
The extension SHALL drop search results that are not pull requests.

#### Scenario: Mixed search results
ID: S-2F1GTP
- **WHEN** a search returns an issue next to a pull request
- **THEN** only the pull request is recorded

### Requirement: Report failures with a readable message
When GitHub cannot be read the extension SHALL report why, and SHALL NOT report partial pull request data for that source.

#### Scenario: Rejected request
ID: S-ZJJM2Q
- **WHEN** GitHub answers with a non-success status such as 401
- **THEN** the failure message is "GitHub rejected the request (401)."

#### Scenario: Errors inside a successful response
ID: S-2K47D5
- **WHEN** GitHub answers with a success status but lists errors in the body
- **THEN** the failure message joins those error messages with "; "

### Requirement: Authenticate with the configured token
The extension SHALL authenticate to GitHub with the token from the settings and SHALL NOT contact GitHub when no token is configured.

#### Scenario: No token
ID: S-TST28R
- **WHEN** the GitHub token is empty or whitespace
- **THEN** no request is sent to GitHub and no failure is reported
