# setup Specification

## Purpose
Defines the settings page and the guidance shown when credentials are missing, so a new user can get GitHub and Jira data flowing without reading any documentation.

## Requirements

### Requirement: Warn when a source is not set up
The popup and the dashboard SHALL show a notice for every source whose credentials are missing: "GitHub token is not set up, so pull requests are not shown." when no GitHub token is saved, and "Jira email and API token are not set up, so Jira issues are not shown." when the Jira email is empty or no Jira API token is saved. A value that is only whitespace SHALL count as empty.

#### Scenario: Nothing configured
ID: S-7RTGRG
- **WHEN** no credentials are saved
- **THEN** both notices are shown

#### Scenario: Only the Jira email is saved
ID: S-KXVT3G
- **WHEN** the Jira email is saved without an API token
- **THEN** the Jira notice is shown

#### Scenario: Everything configured
ID: S-WGYNNV
- **WHEN** a GitHub token, a Jira email and a Jira API token are saved
- **THEN** no notice is shown

#### Scenario: Saved while the popup is open
ID: S-5VFXYQ
- **WHEN** the user saves the missing credentials in the settings page
- **THEN** the notice disappears without reopening the popup or dashboard

### Requirement: Link each notice to token creation
The notices SHALL contain a "Create a token" link per missing source that opens in a new tab, and one "Open settings" button that opens the settings page. The GitHub link SHALL open GitHub's new classic token page with the repo scope and the description "Work Radar" filled in, and the Jira link SHALL open Atlassian's API token page.

#### Scenario: GitHub link
ID: S-2X7V23
- **WHEN** the user follows the GitHub link
- **THEN** it opens `https://github.com/settings/tokens/new?scopes=repo&description=Work+Radar`

#### Scenario: Jira link
ID: S-9BPS5K
- **WHEN** the user follows the Jira link
- **THEN** it opens `https://id.atlassian.com/manage-profile/security/api-tokens`

### Requirement: Collect the credentials in the settings page
The settings page SHALL offer fields for the GitHub token, the Jira account email, the Jira API token and an optional Jira filter query, mask both tokens, load the saved email and filter query, and save them with a Save button that then shows "Saved" until the next edit. It SHALL show for each token whether one is saved, SHALL NOT show a saved token's value, and SHALL offer a Remove button next to a saved token.

#### Scenario: Save
ID: S-311X7B
- **WHEN** the user edits a field and presses Save
- **THEN** the values are stored and "Saved" is shown

#### Scenario: Edit after saving
ID: S-3Q7GVS
- **WHEN** the user changes a field after saving
- **THEN** "Saved" disappears

#### Scenario: Reopen with a saved token
ID: S-X68NZC
- **WHEN** a GitHub token is saved and the user opens the settings page
- **THEN** the GitHub token field is empty and the page says that a token is saved

#### Scenario: Save with an empty token field
ID: S-F1YWSV
- **WHEN** a token is saved and the user presses Save without typing in its field
- **THEN** the saved token is kept

#### Scenario: Replace a token
ID: S-N93FBP
- **WHEN** the user types a new token over a saved one and presses Save
- **THEN** the new token is used from then on

#### Scenario: Remove a token
ID: S-2H1DBY
- **WHEN** the user presses Remove next to a saved token
- **THEN** the token is deleted and the notice for that source appears

### Requirement: Test a token from the settings page
The settings page SHALL offer a Test button next to each token field. It SHALL check the token typed in the field, or the saved token when the field is empty, against its service without saving anything, and SHALL show either "Token works: signed in as <name>." with the account's name or the reason the check failed. The Jira check SHALL use the email as typed in the page, or the saved email when the field is empty. A shown result SHALL disappear when the token field is edited.

#### Scenario: Working GitHub token
ID: S-98129F
- **WHEN** the user types a valid GitHub token and presses Test
- **THEN** the page shows "Token works: signed in as" followed by the GitHub login, and the token is not saved until the user presses Save

#### Scenario: Rejected token
ID: S-KBKRWY
- **WHEN** the service rejects the token
- **THEN** the page shows the failure message, for example "GitHub rejected the request (401)."

#### Scenario: Wrong Jira token while signed in to Jira
ID: S-6S1EKX
- **WHEN** the user is signed in to Jira in the browser, types a wrong Jira token and presses Test
- **THEN** the page shows a failure, not "Token works"

#### Scenario: Saved token tested
ID: S-EPY8JN
- **WHEN** a token is saved, its field is empty and the user presses Test
- **THEN** the saved token is the one checked

#### Scenario: Nothing to test
ID: S-5B95QD
- **WHEN** no token is typed or saved and the user presses Test
- **THEN** the page says there is no token to test

#### Scenario: Jira email missing
ID: S-HNE3GC
- **WHEN** the Jira email is empty in the page and not saved, and the user presses Test next to the Jira token
- **THEN** the page says that Jira needs an account email and a token

#### Scenario: Token edited after a test
ID: S-Y7HD5Y
- **WHEN** the user edits a token field after a test result is shown
- **THEN** the result disappears

### Requirement: Explain the token requirements
The settings page SHALL say that the GitHub token is a classic token with the repo scope that may need to be authorized for an organization that uses single sign-on, SHALL link to both token pages, and SHALL state that tokens are encrypted with a key kept in the same browser profile, which stops tools that scan for token patterns but not someone who can read the whole profile.

#### Scenario: Warning visible
ID: S-ZD2Y3H
- **WHEN** the settings page is open
- **THEN** the sentence "Tokens are encrypted in this browser profile, with a key kept in the same profile." is visible, together with the advice to revoke the GitHub token when the extension is no longer used, because the repo scope also allows writing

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
