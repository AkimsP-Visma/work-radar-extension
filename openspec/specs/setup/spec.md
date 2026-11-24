# setup Specification

## Purpose
Defines the settings page and the guidance shown when credentials are missing, so a new user can get GitHub and Jira data flowing without reading any documentation.

## Requirements

### Requirement: Warn when a source is not set up
The popup and the dashboard SHALL show a notice for every source whose credentials are missing: "GitHub token is not set up, so pull requests are not shown." when the GitHub token is empty, and "Jira email and API token are not set up, so Jira issues are not shown." when the Jira email or the Jira API token is empty. A value that is only whitespace SHALL count as empty.

#### Scenario: Nothing configured
- **WHEN** no credentials are saved
- **THEN** both notices are shown

#### Scenario: Only the Jira email is saved
- **WHEN** the Jira email is saved without an API token
- **THEN** the Jira notice is shown

#### Scenario: Everything configured
- **WHEN** a GitHub token, a Jira email and a Jira API token are saved
- **THEN** no notice is shown

#### Scenario: Saved while the popup is open
- **WHEN** the user saves the missing credentials in the settings page
- **THEN** the notice disappears without reopening the popup or dashboard

### Requirement: Link each notice to token creation
The notices SHALL contain a "Create a token" link per missing source that opens in a new tab, and one "Open settings" button that opens the settings page. The GitHub link SHALL open GitHub's new classic token page with the repo scope and the description "Work Radar" filled in, and the Jira link SHALL open Atlassian's API token page.

#### Scenario: GitHub link
- **WHEN** the user follows the GitHub link
- **THEN** it opens `https://github.com/settings/tokens/new?scopes=repo&description=Work+Radar`

#### Scenario: Jira link
- **WHEN** the user follows the Jira link
- **THEN** it opens `https://id.atlassian.com/manage-profile/security/api-tokens`

### Requirement: Collect the credentials in the settings page
The settings page SHALL offer fields for the GitHub token, the Jira account email, the Jira API token and an optional Jira filter query, mask both tokens, load the saved values, and save them with a Save button that then shows "Saved" until the next edit.

#### Scenario: Save
- **WHEN** the user edits a field and presses Save
- **THEN** the values are stored and "Saved" is shown

#### Scenario: Edit after saving
- **WHEN** the user changes a field after saving
- **THEN** "Saved" disappears

### Requirement: Explain the token requirements
The settings page SHALL say that the GitHub token is a classic token with the repo scope that may need to be authorized for an organization that uses single sign-on, SHALL link to both token pages, and SHALL state that tokens are stored unencrypted in the browser profile.

#### Scenario: Warning visible
- **WHEN** the settings page is open
- **THEN** the sentence "Tokens are stored unencrypted in this browser profile." is visible, together with the advice to revoke the GitHub token when the extension is no longer used, because the repo scope also allows writing
