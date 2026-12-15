# refresh-and-badge Specification

## Purpose
Defines how Work Radar refreshes GitHub and Jira data in the background, what a stored snapshot contains and what the toolbar badge shows, so the user sees what needs attention without opening anything.

## Requirements

### Requirement: Keep a snapshot of five sections
Each refresh SHALL produce a snapshot with the sections "awaiting my review", "my open pull requests", "assigned to me", "Jira assigned to me" and "Jira filter", the failure message of every source that failed, and the time of the refresh, and SHALL store it so that it survives a browser restart.

#### Scenario: Both sources work
- **WHEN** GitHub and Jira are configured and reachable
- **THEN** all five sections are filled and no failure message is present

#### Scenario: Restart
- **WHEN** the browser is restarted
- **THEN** the popup and dashboard show the last stored snapshot until the next refresh completes

### Requirement: A failing source does not affect the other
When GitHub fails the extension SHALL still fill the Jira sections, and when Jira fails it SHALL still fill the GitHub sections. The sections of a failed source SHALL be empty and its failure message SHALL be recorded.

#### Scenario: GitHub fails
- **WHEN** GitHub rejects the request
- **THEN** all three GitHub sections are empty, the Jira sections are filled and the snapshot records the GitHub failure message

#### Scenario: Jira fails
- **WHEN** Jira rejects the request
- **THEN** both Jira sections are empty, the GitHub sections are filled and the snapshot records the Jira failure message

### Requirement: Skip sources that are not configured
The extension SHALL skip a source whose credentials are not configured, leave its sections empty and record no failure for it.

#### Scenario: Nothing configured
- **WHEN** no credentials are configured
- **THEN** all sections are empty and no failure is recorded

### Requirement: Refresh on a schedule and on demand
The extension SHALL refresh when it is installed, when the browser starts, every 2 minutes, when the popup or dashboard asks for it, and when a credential or the filter in the settings changes.

#### Scenario: Settings saved
- **WHEN** the user saves a new GitHub token
- **THEN** a refresh starts without any further action

#### Scenario: Refresh button
- **WHEN** the user presses Refresh in the popup or dashboard
- **THEN** a refresh runs and the view updates when it completes

### Requirement: Badge counts what waits on me
The toolbar badge SHALL show, on a red background, the number of pull requests awaiting my review plus the number of Jira issues assigned to me that are in a status that needs my action, which is "Test NOK", and SHALL NOT count any other section or status. Statuses SHALL be matched ignoring letter case.

#### Scenario: Reviews and failed tests
- **WHEN** one pull request awaits the user's review and one assigned issue is in "Test NOK"
- **THEN** the badge shows 2 on red

#### Scenario: Other work does not count
- **WHEN** no review is requested and no assigned issue is in "Test NOK", but the user has open pull requests and assigned issues in other statuses
- **THEN** the badge text is empty

#### Scenario: Filter results do not count twice
- **WHEN** an issue in "Test NOK" appears only in the "Jira filter" section
- **THEN** it is not counted

### Requirement: Badge signals a failure
When GitHub or Jira failed, the badge SHALL show "!" on an amber background instead of a count.

#### Scenario: GitHub fails
- **WHEN** GitHub fails on a refresh
- **THEN** the badge shows "!" on amber

#### Scenario: Jira fails while reviews are waiting
- **WHEN** Jira fails on a refresh in which two reviews are awaited
- **THEN** the badge shows "!" on amber, not 2, because the count would leave out issues in "Test NOK"

#### Scenario: Recovery
- **WHEN** the next refresh succeeds
- **THEN** the badge shows the count again, or nothing when the count is zero

### Requirement: Badge tooltip explains the badge
Hovering the toolbar icon SHALL show a tooltip headed "Work Radar". When nothing failed it SHALL list each reason with its count, "Review requested" for pull requests awaiting my review and the status name for each actionable status, or "Nothing waits on you" when there are none. When GitHub or Jira failed it SHALL instead list "GitHub failed: " or "Jira failed: " followed by the failure message, for each failed source.

#### Scenario: Reviews and failed tests
- **WHEN** two pull requests await the user's review and one assigned issue is in "Test NOK"
- **THEN** the tooltip reads "Work Radar", then "Review requested: 2", then "Test NOK: 1", each on its own line

#### Scenario: Nothing waits
- **WHEN** nothing waits on the user and nothing failed
- **THEN** the tooltip reads "Work Radar" and "Nothing waits on you"

#### Scenario: Token expired
- **WHEN** GitHub rejects the token
- **THEN** the tooltip lists "GitHub failed: " followed by the message, and no counts

### Requirement: Log failures
Each failed refresh of a source SHALL be written to the extension's background console with the source name and message.

#### Scenario: Jira rejected
- **WHEN** Jira rejects a refresh
- **THEN** the background console shows "Work Radar: jira refresh failed:" followed by the message
