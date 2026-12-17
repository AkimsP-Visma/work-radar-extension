## MODIFIED Requirements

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
