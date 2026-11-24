# github-pull-requests Specification

## Purpose
Defines which GitHub pull requests Work Radar fetches for the token's owner and what it records about each one, so the badge, popup and dashboard can show them.

## Requirements

### Requirement: Fetch open pull requests awaiting my review
The extension SHALL fetch the open, non-archived pull requests that request a review from the token's owner, at most 50.

#### Scenario: Review requested
- **WHEN** an open pull request requests a review from the token's owner
- **THEN** it is part of the "awaiting my review" list

#### Scenario: Pull request is closed or merged
- **WHEN** a pull request that requested a review is closed or merged
- **THEN** it is not part of the list

#### Scenario: Repository is archived
- **WHEN** a pull request lives in an archived repository
- **THEN** it is not part of the list

### Requirement: Fetch my own open pull requests
The extension SHALL fetch the open, non-archived pull requests authored by the token's owner, drafts included, at most 50.

#### Scenario: Draft pull request
- **WHEN** the token's owner has an open draft pull request
- **THEN** it is part of the "my open pull requests" list and is marked as a draft

### Requirement: Record details of each pull request
For every pull request the extension SHALL record its title, link, repository as owner/name, number, author login, created time, updated time, draft flag, review decision, check state and labels.

#### Scenario: Review decision
- **WHEN** GitHub reports a review decision of approved, changes requested or review required
- **THEN** that decision is recorded

#### Scenario: No review decision
- **WHEN** GitHub reports no review decision
- **THEN** the review decision is recorded as none

#### Scenario: Check state of the latest commit
- **WHEN** the latest commit of a pull request has a combined check state of success, failure, error, pending or expected
- **THEN** that state is recorded

#### Scenario: No checks
- **WHEN** the latest commit has no checks
- **THEN** the check state is recorded as none

#### Scenario: Deleted author
- **WHEN** the author's account no longer exists
- **THEN** the author is recorded as "ghost"

### Requirement: Record label colors
Each label SHALL be recorded with its name and the color GitHub assigns it, as a lowercase `#rrggbb` value, and SHALL be limited to the first 10 labels of a pull request.

#### Scenario: Valid color
- **WHEN** GitHub reports a label color of `E99695`
- **THEN** the recorded color is `#e99695`

#### Scenario: Color that is not a six digit hex value
- **WHEN** a label color is anything other than six hexadecimal digits
- **THEN** the label is recorded without a color

### Requirement: Ignore results that are not pull requests
The extension SHALL drop search results that are not pull requests.

#### Scenario: Mixed search results
- **WHEN** a search returns an issue next to a pull request
- **THEN** only the pull request is recorded

### Requirement: Report failures with a readable message
When GitHub cannot be read the extension SHALL report why, and SHALL NOT report partial pull request data for that source.

#### Scenario: Rejected request
- **WHEN** GitHub answers with a non-success status such as 401
- **THEN** the failure message is "GitHub rejected the request (401)."

#### Scenario: Errors inside a successful response
- **WHEN** GitHub answers with a success status but lists errors in the body
- **THEN** the failure message joins those error messages with "; "

### Requirement: Authenticate with the configured token
The extension SHALL authenticate to GitHub with the token from the settings and SHALL NOT contact GitHub when no token is configured.

#### Scenario: No token
- **WHEN** the GitHub token is empty or whitespace
- **THEN** no request is sent to GitHub and no failure is reported
