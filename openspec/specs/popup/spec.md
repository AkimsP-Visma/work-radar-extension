# popup Specification

## Purpose
Defines the small window that opens from the toolbar icon, giving a quick count per section and a way to reach the dashboard and the settings.

## Requirements

### Requirement: Show a count per section
The popup SHALL list the sections "Awaiting my review", "My open pull requests", "Assigned to me" (Jira) and, only while they have items, "Assigned to me" (GitHub) and "My filter" (Jira), each led by the GitHub or Jira icon of its source and followed by the number of items, and SHALL list each failed source as `<source>: <message>`.

#### Scenario: Counts
ID: S-RQ2C8W
- **WHEN** the snapshot holds 0 pull requests awaiting review, 8 open pull requests and 11 assigned Jira issues
- **THEN** the popup shows 0, 8 and 11 next to "Awaiting my review" and "My open pull requests" (GitHub icon) and "Assigned to me" (Jira icon)

#### Scenario: No pull requests assigned
ID: S-NMR9WQ
- **WHEN** no open pull request is assigned to the token's owner
- **THEN** the popup does not list the GitHub "Assigned to me"

#### Scenario: No filter results
ID: S-2CC27Y
- **WHEN** the Jira filter has no results
- **THEN** the popup does not list the Jira "My filter"

#### Scenario: Before the first refresh
ID: S-867TQQ
- **WHEN** no snapshot has been stored yet
- **THEN** the popup shows "Nothing loaded yet."

### Requirement: Offer the main actions
The popup SHALL offer "Open dashboard", which opens the dashboard in a new tab, "Refresh", which is disabled and reads "Refreshing..." while a refresh runs, and "Settings", which opens the settings page.

#### Scenario: Open dashboard
ID: S-NGK1J5
- **WHEN** the user presses "Open dashboard"
- **THEN** the dashboard opens in a new browser tab

### Requirement: Update without reopening
The popup SHALL show a newly stored snapshot while it stays open.

#### Scenario: Refresh pressed
ID: S-8F8F3E
- **WHEN** the user presses Refresh
- **THEN** the counts update when the refresh completes

### Requirement: Show the extension version
The popup SHALL show the installed version of the extension in muted text below the buttons, as a link that opens the release notes in a new tab. A released build, whose version ends in its build number, SHALL link to the notes of its own release; any other build SHALL link to the list of releases.

#### Scenario: Released build
ID: S-K88N9F
- **WHEN** the installed version is "0.6.0.11"
- **THEN** the popup reads "v0.6.0.11" and pressing it opens the notes of the release "v0.6.0.11" in a new tab

#### Scenario: Local build
ID: S-W3EAH0
- **WHEN** the installed version is "0.6.0"
- **THEN** the popup reads "v0.6.0" and pressing it opens the list of releases in a new tab
