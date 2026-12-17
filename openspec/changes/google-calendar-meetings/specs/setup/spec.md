## ADDED Requirements

### Requirement: Turn the calendar on and off in the settings page
The settings page SHALL offer a "Show today's Google Calendar meetings" switch, on by default, that is saved with the other settings, and SHALL say that the meetings are read from the Google account the browser is signed in to, for the Jira email address. Saving a change to the switch SHALL start a refresh.

#### Scenario: Default
ID: S-73HPNT
- **WHEN** the user opens the settings page for the first time
- **THEN** the calendar switch is on

#### Scenario: Turn off
ID: S-QH4GFQ
- **WHEN** the user turns the switch off and presses Save
- **THEN** a refresh starts and the dashboard shows no meetings strip or column

#### Scenario: Calendar is not a missing credential
ID: S-B2JSSR
- **WHEN** the calendar is on and the browser is not signed in to Google
- **THEN** no setup notice for the calendar is shown in the popup
