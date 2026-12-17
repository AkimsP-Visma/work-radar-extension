# platform-conventions Specification

## Purpose
Collects the rules that apply to every part of Work Radar, so the feature specs do not repeat them: where it connects, where data and credentials live, how external text is shown and how it looks.

## Requirements

### Requirement: Contact only GitHub and the Visma Horizon Jira site
The extension SHALL send requests only to `https://api.github.com`, `https://vismahorizon.atlassian.net` and, while the calendar is turned on, `https://calendar.google.com`, and SHALL NOT contact any other host. It SHALL send the browser's cookies only with requests to `https://calendar.google.com`.

#### Scenario: Refresh
ID: S-SNXC63
- **WHEN** a refresh runs
- **THEN** every request goes to one of those three hosts

#### Scenario: Calendar turned off
ID: S-EGH150
- **WHEN** a refresh runs and the calendar is turned off
- **THEN** no request goes to `https://calendar.google.com`

### Requirement: Keep credentials and items local
The extension SHALL keep credentials, the filter query and fetched items only in the browser profile's local extension storage, SHALL send a credential only to the service it belongs to, and SHALL NOT send any item to a third party.

#### Scenario: Ticket with a customer name
ID: S-YGVRNY
- **WHEN** a Jira summary contains a customer's name
- **THEN** it is displayed to the user and stored locally, and sent nowhere

### Requirement: Keep tokens encrypted and out of the pages
The extension SHALL store the GitHub token and the Jira API token only in encrypted form, under stored names that do not say "token", SHALL NOT show or hand a saved token to the popup, dashboard or settings page, and SHALL make every request that carries a token from its background worker.

#### Scenario: Stored data scanned for tokens
ID: S-QS7YGT
- **WHEN** a program searches the extension's stored data for `ghp_`, `github_pat_` or an Atlassian token prefix
- **THEN** it finds nothing, and no stored name contains the word "token"

#### Scenario: Status change from the dashboard
ID: S-0Y770V
- **WHEN** the user moves a Jira issue to another status in the dashboard
- **THEN** the dashboard asks the background worker, which makes the Jira request, and the dashboard never receives the token

#### Scenario: Update from plain-text storage
ID: S-DYBSFS
- **WHEN** the extension is updated from a version that stored the tokens in plain text
- **THEN** the plain-text tokens are deleted and the user enters them again

### Requirement: Show external text as text
Titles, summaries, labels, repository names, author names and failure messages SHALL be displayed as plain text and SHALL NOT be interpreted as markup.

#### Scenario: Markup in a title
ID: S-6JWS71
- **WHEN** a pull request title contains `<img src=x onerror=alert(1)>`
- **THEN** the title is displayed literally and nothing is executed

### Requirement: Follow the system color theme
The popup, dashboard and settings page SHALL use a light palette or a dark palette according to the system preference.

#### Scenario: Dark system theme
ID: S-HVT8ZW
- **WHEN** the system prefers a dark theme
- **THEN** the pages render with dark backgrounds and light text

### Requirement: Show a radar animation behind the popup and dashboard
The popup and dashboard SHALL show a faint animated radar behind their content. It SHALL be teal and slow while nothing waits on the user, and orange, faster and with pulsing blips while something does. It SHALL NOT receive clicks and SHALL animate regardless of the system's reduced-motion preference.

#### Scenario: Nothing waits
ID: S-30CP4E
- **WHEN** no review is requested and no assigned Jira issue is in an actionable status
- **THEN** a slow teal radar sweep is shown behind the content

#### Scenario: Something waits
ID: S-KTMZRD
- **WHEN** at least one item waits on the user
- **THEN** a faster orange sweep with pulsing blips is shown behind the content

#### Scenario: Animations disabled in the system
ID: S-GAQW9A
- **WHEN** the system has animations turned off
- **THEN** the radar still moves

### Requirement: Keep the radar sweep tied to the clock
The sweep's angle SHALL depend only on the current time and its period: it points at the same angle for the same moment, so the popup and the dashboard show it in the same position, and closing and reopening a page does not restart it from the top.

#### Scenario: Popup and dashboard open together
ID: S-7FNTZK
- **WHEN** the popup and the dashboard are both open and nothing waits on the user
- **THEN** both sweeps point at the same angle

#### Scenario: Popup reopened
ID: S-ZWYFG5
- **WHEN** the popup is closed and reopened some seconds later
- **THEN** the sweep has advanced by the elapsed time instead of starting again at the top
