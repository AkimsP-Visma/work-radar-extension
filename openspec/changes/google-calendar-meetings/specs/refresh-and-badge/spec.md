## MODIFIED Requirements

### Requirement: Keep a snapshot of five sections
Each refresh SHALL produce a snapshot with the sections "awaiting my review", "my open pull requests", "assigned to me", "Jira assigned to me" and "Jira filter", today's meetings, the failure message of every source that failed, and the time of the refresh, and SHALL store it so that it survives a browser restart.

#### Scenario: Both sources work
ID: S-MR7P6C
- **WHEN** GitHub and Jira are configured and reachable
- **THEN** all five sections are filled and no failure message is present

#### Scenario: Restart
ID: S-HH1TDV
- **WHEN** the browser is restarted
- **THEN** the popup and dashboard show the last stored snapshot until the next refresh completes

#### Scenario: Calendar works
ID: S-7S7FWC
- **WHEN** the calendar is turned on and Google Calendar is reachable
- **THEN** the snapshot holds today's meetings

## ADDED Requirements

### Requirement: The calendar does not change the badge
Meetings SHALL NOT be counted in the badge, and a calendar failure SHALL NOT turn the badge into "!". A failing calendar SHALL NOT affect the GitHub and Jira sections, and a failing GitHub or Jira SHALL NOT affect the meetings.

#### Scenario: Meeting starts soon
ID: S-JNEESC
- **WHEN** a meeting starts in 2 minutes and nothing else waits on the user
- **THEN** the badge shows nothing

#### Scenario: Not signed in to Google
ID: S-E5J4ZE
- **WHEN** the calendar fails and GitHub and Jira succeed
- **THEN** the badge shows the count of what waits on the user, not "!"

#### Scenario: Jira fails
ID: S-3KEC5Z
- **WHEN** Jira fails and the calendar succeeds
- **THEN** the snapshot holds today's meetings
