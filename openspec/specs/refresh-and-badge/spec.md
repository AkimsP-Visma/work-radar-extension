# refresh-and-badge Specification

## Purpose
Defines how Work Radar refreshes GitHub and Jira data in the background, what a stored snapshot contains and what the toolbar badge shows, so the user sees what needs attention without opening anything.

## Requirements

### Requirement: Keep a snapshot of four sections
Each refresh SHALL produce a snapshot with the sections "awaiting my review", "my open pull requests", "Jira assigned to me" and "Jira filter", the failure message of every source that failed, and the time of the refresh, and SHALL store it so that it survives a browser restart.

#### Scenario: Both sources work
- **WHEN** GitHub and Jira are configured and reachable
- **THEN** all four sections are filled and no failure message is present

#### Scenario: Restart
- **WHEN** the browser is restarted
- **THEN** the popup and dashboard show the last stored snapshot until the next refresh completes

### Requirement: A failing source does not affect the other
When GitHub fails the extension SHALL still fill the Jira sections, and when Jira fails it SHALL still fill the GitHub sections. The sections of a failed source SHALL be empty and its failure message SHALL be recorded.

#### Scenario: GitHub fails
- **WHEN** GitHub rejects the request
- **THEN** both GitHub sections are empty, the Jira sections are filled and the snapshot records the GitHub failure message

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

### Requirement: Badge counts items awaiting my review
The toolbar badge SHALL show the number of pull requests awaiting my review on a red background, and SHALL NOT count any other section.

#### Scenario: Review requested
- **WHEN** three pull requests await the user's review
- **THEN** the badge shows 3 on red

#### Scenario: Other sections are full
- **WHEN** no review is requested but the user has open pull requests and assigned Jira issues
- **THEN** the badge text is empty

### Requirement: Badge signals a GitHub failure
When nothing awaits my review and GitHub failed, the badge SHALL show "!" on an amber background. A Jira failure SHALL NOT change the badge.

#### Scenario: GitHub failure with nothing waiting
- **WHEN** GitHub fails and the review section is empty
- **THEN** the badge shows "!" on amber

#### Scenario: Jira failure
- **WHEN** Jira fails and the review section is empty
- **THEN** the badge text is empty

#### Scenario: GitHub failure after a successful refresh
- **WHEN** GitHub fails on a refresh that follows one in which reviews were awaited
- **THEN** the badge shows "!" on amber, because the failed source's sections are empty

### Requirement: Log failures
Each failed refresh of a source SHALL be written to the extension's background console with the source name and message.

#### Scenario: Jira rejected
- **WHEN** Jira rejects a refresh
- **THEN** the background console shows "Work Radar: jira refresh failed:" followed by the message
