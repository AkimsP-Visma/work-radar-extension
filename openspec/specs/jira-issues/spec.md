# jira-issues Specification

## Purpose
Defines which Jira Cloud issues Work Radar fetches for the signed-in user from the Visma Horizon Atlassian site and what it records about each one, so the popup and dashboard can show them.

## Requirements

### Requirement: Fetch my unfinished assigned issues
The extension SHALL fetch the issues assigned to the signed-in user whose status category is not Done, most recently updated first, at most 100.

#### Scenario: Assigned and in progress
ID: S-MAAG1V
- **WHEN** an issue is assigned to the user and its status category is To Do or In Progress
- **THEN** it is part of the "assigned to me" list

#### Scenario: Assigned and done
ID: S-9MT7EV
- **WHEN** an assigned issue is in a Done status category
- **THEN** it is not part of the list

### Requirement: Fetch issues matching my filter
When a filter query is configured, the extension SHALL fetch the issues that query returns, in the order the query defines, at most 100.

#### Scenario: Filter configured
ID: S-12JD5S
- **WHEN** the filter is `project = NUMO AND status = "In Review"`
- **THEN** the matching issues form the "my filter" list

#### Scenario: No filter configured
ID: S-J0RBEB
- **WHEN** the filter is empty
- **THEN** no filter query is sent and the "my filter" list is empty

### Requirement: Record details of each issue
For every issue the extension SHALL record its key, summary, link, status name, status category, priority name, issue type, labels, flagged state and updated time, where the link is `https://vismahorizon.atlassian.net/browse/<key>`.

#### Scenario: Issue without priority
ID: S-Q6YCYT
- **WHEN** the project has priorities switched off
- **THEN** the priority is recorded as none

#### Scenario: Labels
ID: S-49B6FE
- **WHEN** an issue has the labels `backend` and `support`
- **THEN** both are recorded by name without a color

### Requirement: Record whether an issue is flagged
The extension SHALL record for each issue whether it is flagged in Jira. When the flagged state cannot be determined, the issues SHALL still be recorded, as not flagged.

#### Scenario: Flagged issue
ID: S-WXZDR7
- **WHEN** an issue is flagged in Jira
- **THEN** it is recorded as flagged

#### Scenario: Issue without a flag
ID: S-XJ88GZ
- **WHEN** an issue is not flagged
- **THEN** it is recorded as not flagged

#### Scenario: Flagged state unavailable
ID: S-VQ5FKE
- **WHEN** the site has no Flagged field or Jira rejects the lookup of it
- **THEN** the issues are recorded as not flagged and the refresh still succeeds

### Requirement: Report failures with a readable message
When Jira cannot be read the extension SHALL report why, and SHALL NOT report partial issue data for that source.

#### Scenario: Redirected
ID: S-59HSM6
- **WHEN** Jira answers with a redirect, for example to a sign-in page
- **THEN** the failure message is "Jira redirected the request: check the base url and that the API token is valid."

#### Scenario: Rejected request
ID: S-PQCBMW
- **WHEN** Jira answers with a non-success status such as 401
- **THEN** the failure message is "Jira rejected the request (401)."

#### Scenario: Not JSON
ID: S-QQW7MK
- **WHEN** Jira answers with a page that is not JSON
- **THEN** the failure message is "Jira answered with a page that is not JSON: check the base url."

### Requirement: Authenticate with email and API token
The extension SHALL authenticate to Jira with the configured account email and API token alone, SHALL NOT send the browser's Jira cookies, and SHALL NOT contact Jira unless both are configured.

#### Scenario: Wrong token while signed in to Jira in the browser
ID: S-PQ4MSV
- **WHEN** the user is signed in to Jira in the browser and the configured API token is wrong
- **THEN** Jira requests fail as rejected instead of succeeding on the browser session

#### Scenario: Only the email is configured
ID: S-C7EB83
- **WHEN** the Jira email is set but the API token is empty
- **THEN** no request is sent to Jira and no failure is reported

### Requirement: Move an issue to a status Jira allows
The extension SHALL list, for one issue, the statuses Jira allows it to move to, and SHALL move it to the one the user picks. A move that Jira refuses SHALL leave the issue unchanged and report Jira's reason.

#### Scenario: List the moves
ID: S-33JTFG
- **WHEN** the moves of an issue in "Open" are requested
- **THEN** exactly the statuses Jira offers from "Open" for that issue are listed

#### Scenario: Move
ID: S-HJ2NJ1
- **WHEN** the user picks "In Progress" for an issue
- **THEN** the issue is moved to that status in Jira

#### Scenario: Jira refuses
ID: S-0Y1V8J
- **WHEN** the move needs a field Jira says is required, such as a resolution
- **THEN** the issue stays in its status and the message includes "Resolution is required."

