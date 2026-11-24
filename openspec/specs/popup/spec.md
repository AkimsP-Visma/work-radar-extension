# popup Specification

## Purpose
Defines the small window that opens from the toolbar icon, giving a quick count per section and a way to reach the dashboard and the settings.

## Requirements

### Requirement: Show a count per section
The popup SHALL list the four sections with the number of items in each, and SHALL list each failed source as `<source>: <message>`.

#### Scenario: Counts
- **WHEN** the snapshot holds 0 pull requests awaiting review, 8 open pull requests, 11 assigned Jira issues and 0 filter results
- **THEN** the popup shows 0, 8, 11 and 0 next to the matching section names

#### Scenario: Before the first refresh
- **WHEN** no snapshot has been stored yet
- **THEN** the popup shows "Nothing loaded yet."

### Requirement: Offer the main actions
The popup SHALL offer "Open dashboard", which opens the dashboard in a new tab, "Refresh", which is disabled and reads "Refreshing..." while a refresh runs, and "Settings", which opens the settings page.

#### Scenario: Open dashboard
- **WHEN** the user presses "Open dashboard"
- **THEN** the dashboard opens in a new browser tab

### Requirement: Update without reopening
The popup SHALL show a newly stored snapshot while it stays open.

#### Scenario: Refresh pressed
- **WHEN** the user presses Refresh
- **THEN** the counts update when the refresh completes
