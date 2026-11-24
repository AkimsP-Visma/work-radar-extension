# dashboard Specification

## Purpose
Defines the full-page Work Radar dashboard that lists pull requests and Jira issues in one place, so the user can see everything that concerns them on a wide screen.

## Requirements

### Requirement: Show four sections in two columns
The dashboard SHALL show the sections "Awaiting my review" and "My open pull requests" in a GitHub column, and "Jira: assigned to me" and "Jira: my filter" in a Jira column, each with a heading that shows its item count.

#### Scenario: Wide window
- **WHEN** the window is wide enough for each column to be at least 560 px
- **THEN** the GitHub column is on the left and the Jira column is on the right, side by side

#### Scenario: Narrow window
- **WHEN** the window is too narrow for two columns of 560 px
- **THEN** the GitHub column is shown above the Jira column

#### Scenario: Empty section
- **WHEN** a section has no items
- **THEN** it shows "Nothing here."

### Requirement: Describe a pull request on its card
A pull request card SHALL show the title as a link that opens the pull request in a new tab, the repository and number, the author, the time since it was opened, and chips for draft status, review decision, check state and labels.

#### Scenario: Review decision chip
- **WHEN** a pull request is approved, has changes requested or still needs review
- **THEN** the chip reads "Approved" in green, "Changes requested" in red or "Review required" in amber

#### Scenario: Check state chip
- **WHEN** the latest checks passed, failed or errored, are running or are expected
- **THEN** the chip reads "Checks passed" in green, "Checks failed" or "Checks errored" in red, "Checks running" or "Checks expected" in amber

#### Scenario: Draft
- **WHEN** a pull request is a draft
- **THEN** a "Draft" chip is shown

### Requirement: Describe a Jira issue on its card
A Jira card SHALL show the summary as a link that opens the issue in a new tab, the key, the issue type, the time since it was last updated, and chips for the status, the priority when there is one, and the labels.

#### Scenario: No priority
- **WHEN** an issue has no priority
- **THEN** no priority chip is shown

### Requirement: Color GitHub labels
A GitHub label chip SHALL use the label's GitHub color for its border and as a light tint of its background, and SHALL keep the theme's text color. A label without a color, and every Jira label, SHALL use a neutral border.

#### Scenario: Colored label
- **WHEN** a label has the color `#d73a4a`
- **THEN** its chip has a border in that color and a faint tint of it behind readable text

### Requirement: Show times as short ages
An age SHALL be shown in minutes below one hour, in hours below one day and in days from then on, written as `30m`, `7h` or `4d`, and SHALL never be negative.

#### Scenario: Examples
- **WHEN** an item was created 30 minutes, 7 hours or 4 days ago
- **THEN** its age reads `30m`, `7h` or `4d`

### Requirement: Show a failed source's message in place of its sections
When a source failed, its column SHALL show the failure message, headed by the source name, instead of its sections, and SHALL NOT show items from an earlier refresh. The other column SHALL be unaffected.

#### Scenario: Jira fails
- **WHEN** the snapshot records that Jira failed with a message
- **THEN** the Jira column shows the heading "Jira" and the message, without section headings or "Nothing here.", and the GitHub column shows its sections as usual

#### Scenario: A source recovers
- **WHEN** a refresh after a failure succeeds
- **THEN** the column shows its sections again

### Requirement: Show freshness and refresh
The header SHALL show how long ago the data was refreshed and a Refresh button that is disabled and reads "Refreshing..." while a refresh runs.

#### Scenario: Before the first refresh
- **WHEN** no snapshot has been stored yet
- **THEN** the dashboard shows "Nothing loaded yet."

### Requirement: Update without a reload
The dashboard SHALL show a newly stored snapshot without the user reloading the page.

#### Scenario: Background refresh
- **WHEN** a background refresh stores a new snapshot while the dashboard is open
- **THEN** the sections update in place
