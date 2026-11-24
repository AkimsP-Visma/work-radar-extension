# platform-conventions Specification

## Purpose
Collects the rules that apply to every part of Work Radar, so the feature specs do not repeat them: where it connects, where data and credentials live, how external text is shown and how it looks.

## Requirements

### Requirement: Contact only GitHub and the Visma Horizon Jira site
The extension SHALL send requests only to `https://api.github.com` and `https://vismahorizon.atlassian.net`, and SHALL NOT contact any other host.

#### Scenario: Refresh
- **WHEN** a refresh runs
- **THEN** every request goes to one of those two hosts

### Requirement: Keep credentials and items local
The extension SHALL keep credentials, the filter query and fetched items only in the browser profile's local extension storage, SHALL send a credential only to the service it belongs to, and SHALL NOT send any item to a third party.

#### Scenario: Ticket with a customer name
- **WHEN** a Jira summary contains a customer's name
- **THEN** it is displayed to the user and stored locally, and sent nowhere

### Requirement: Show external text as text
Titles, summaries, labels, repository names, author names and failure messages SHALL be displayed as plain text and SHALL NOT be interpreted as markup.

#### Scenario: Markup in a title
- **WHEN** a pull request title contains `<img src=x onerror=alert(1)>`
- **THEN** the title is displayed literally and nothing is executed

### Requirement: Follow the system color theme
The popup, dashboard and settings page SHALL use a light palette or a dark palette according to the system preference.

#### Scenario: Dark system theme
- **WHEN** the system prefers a dark theme
- **THEN** the pages render with dark backgrounds and light text
