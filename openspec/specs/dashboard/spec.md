# dashboard Specification

## Purpose
Defines the full-page Work Radar dashboard that lists pull requests and Jira issues in one place, so the user can see everything that concerns them on a wide screen.

## Requirements

### Requirement: Show the sections in two columns
The dashboard SHALL show the sections "Awaiting my review", "My open pull requests" and "Assigned to me" in a GitHub column, and "Jira: assigned to me" and "Jira: my filter" in a Jira column, each with a heading that shows its item count.

#### Scenario: Wide window
- **WHEN** the window is wide enough for each column to be at least 560 px
- **THEN** the GitHub column is on the left and the Jira column is on the right, side by side

#### Scenario: Narrow window
- **WHEN** the window is too narrow for two columns of 560 px
- **THEN** the GitHub column is shown above the Jira column

#### Scenario: Empty section
- **WHEN** "Awaiting my review", "My open pull requests" or "Jira: assigned to me" has no items
- **THEN** it shows "Nothing here."

#### Scenario: No filter results
- **WHEN** the Jira filter has no results, or no filter is configured
- **THEN** the "Jira: my filter" section is not shown at all

#### Scenario: No pull requests assigned
- **WHEN** no open pull request is assigned to the token's owner
- **THEN** the "Assigned to me" section is not shown at all

#### Scenario: Position of the assigned section
- **WHEN** pull requests are assigned to the token's owner
- **THEN** "Assigned to me" is listed between "My open pull requests" and "GitHub Actions"

### Requirement: Describe a pull request on its card
A pull request card SHALL show the title as a link that opens the pull request in a new tab, the repository and number, the author, the time since it was opened, and chips for draft status and labels. Its review status, check state and merge conflicts SHALL be shown as icon-and-text indicators in a column on the right of the card, apart from the chips.

#### Scenario: Review status indicator
- **WHEN** a pull request is approved, has changes requested or has a review pending
- **THEN** the indicator reads "Approved" with a check icon in green, "Changes requested" with a cross icon in red or "Review pending" with a clock icon in amber

#### Scenario: No review status
- **WHEN** a pull request has no review status
- **THEN** no review indicator is shown

#### Scenario: Check state indicator
- **WHEN** the latest checks passed, failed or errored, are running or are expected
- **THEN** the indicator reads "Checks passed" with a check icon in green, "Checks failed" or "Checks errored" with a cross icon in red, "Checks running" or "Checks expected" with a clock icon in amber

#### Scenario: Merge conflicts indicator
- **WHEN** a pull request has merge conflicts
- **THEN** a red "Merge conflicts" indicator with a warning icon is shown below the review and check indicators

#### Scenario: No merge conflicts
- **WHEN** a pull request has no merge conflicts or GitHub has not yet worked out whether it has
- **THEN** no merge conflicts indicator is shown

#### Scenario: Draft
- **WHEN** a pull request is a draft
- **THEN** a "Draft" chip is shown

### Requirement: Describe a Jira issue on its card
A Jira card SHALL show the summary as a link that opens the issue in a new tab, the key, the issue type, the time since it was last updated, and chips for the status, the priority when there is one, and the labels.

#### Scenario: No priority
- **WHEN** an issue has no priority
- **THEN** no priority chip is shown

#### Scenario: Flagged issue
- **WHEN** an issue is flagged in Jira
- **THEN** its card has a #221f16 background and a #7d520f border in the dark theme and an orange "Flagged" indicator with a flag icon on the right

#### Scenario: Issue that is not flagged
- **WHEN** an issue is not flagged
- **THEN** its card has the normal background and no flag indicator

### Requirement: Group Jira issues by status
Each Jira section SHALL group its issues under a heading that shows the status and the number of issues in it. Issues SHALL keep their incoming order inside a group, status names SHALL be matched ignoring letter case, and a status without issues SHALL NOT be shown.

#### Scenario: Order inside a group
- **WHEN** three In Progress issues arrive in the order A-1, A-3, A-4
- **THEN** they are shown in that order under the In Progress heading

#### Scenario: Different letter case
- **WHEN** one issue is in "PO ACCEPTANCE" and another in "po acceptance"
- **THEN** both are shown under one group

#### Scenario: Status without issues
- **WHEN** no issue is in "Testing"
- **THEN** no "Testing" heading is shown

### Requirement: Order status groups by the workflow
Status groups SHALL follow the workflow order Open, To Do, Ready for grooming, Ready for dev, In design, Test NOK, In Progress, Awaiting Support, Code Review, Waiting to Merge, Ready for Test, Testing, PO ACCEPTANCE. A status outside that list SHALL come after the listed ones, in the order it first appears.

#### Scenario: Workflow order
- **WHEN** the assigned issues are in the statuses Testing, Open and Code Review, in that order
- **THEN** the groups appear as Open, Code Review, Testing

#### Scenario: Status outside the workflow
- **WHEN** an issue is in a status such as "Blocked" that is not in the list
- **THEN** its group appears after every group from the list

### Requirement: Color Jira statuses
Each status of the workflow SHALL have its own color, used as the border and a light tint of the status chip on a card and of the chip in the group heading, with the theme's text color kept. A status outside the workflow SHALL use a neutral border.

#### Scenario: Known status
- **WHEN** an issue is in "Test NOK"
- **THEN** its card chip and its group heading chip share one color that no other workflow status has

#### Scenario: Unknown status
- **WHEN** an issue is in a status outside the workflow
- **THEN** its chips have a neutral border and no tint

### Requirement: Collapse Jira status groups
Each Jira status heading SHALL be a control that hides or shows the issues of its group, leaving the heading with its count visible. A collapsed status SHALL stay collapsed in both Jira sections, after a refresh, after the dashboard is reloaded and after the browser is restarted, and every status SHALL start expanded.

#### Scenario: Collapse a group
- **WHEN** the user activates the "Testing" heading
- **THEN** the Testing issues are hidden, the heading with its count stays, and activating it again shows them

#### Scenario: Both sections
- **WHEN** "Testing" is collapsed in "Jira: assigned to me"
- **THEN** it is also collapsed in "Jira: my filter"

#### Scenario: Reload
- **WHEN** the dashboard is reloaded after "Testing" was collapsed
- **THEN** the Testing group is still collapsed

#### Scenario: Different letter case
- **WHEN** "PO ACCEPTANCE" is collapsed and an issue arrives in "po acceptance"
- **THEN** that issue is hidden too

### Requirement: Change a Jira issue's status from its card
The status on a Jira card SHALL be a control. Activating it SHALL show the statuses Jira allows the issue to move to, and picking one SHALL move the issue and refresh the dashboard so the card appears in its new group. When the move fails, the card SHALL show the failure message and the issue SHALL stay where it was.

#### Scenario: Pick a status
- **WHEN** the user activates the status of an issue and picks "In Progress"
- **THEN** the issue is moved in Jira and, after the refresh, appears in the "In Progress" group

#### Scenario: No moves
- **WHEN** Jira offers no moves for the issue
- **THEN** the card says "No moves available."

#### Scenario: Move fails
- **WHEN** Jira refuses the move
- **THEN** the card shows Jira's message and the issue keeps its status

### Requirement: Show the pull requests linked to a Jira issue
A Jira card SHALL show a chip for each of "open", "draft" and "merged" that has at least one pull request mentioning the issue key, with its count, and SHALL show no chip for a state with none or for closed pull requests.

#### Scenario: Open and merged
- **WHEN** an issue has 2 open and 1 merged pull requests
- **THEN** its card shows "2 open PRs" and "1 merged PR" and no draft chip

#### Scenario: None
- **WHEN** no pull request mentions the issue
- **THEN** the card shows no pull request chip

### Requirement: Mark what is ready to move on
A card that is ready to move on SHALL show a glowing cyan bar along its left edge, and hovering the card SHALL show a tooltip that says why. The mark SHALL NOT change the badge count, the notifications or the order of the cards.

#### Scenario: Reduced motion
- **WHEN** the system asks for reduced motion
- **THEN** the glow on the bar still moves

#### Scenario: Not ready
- **WHEN** a card is not ready to move on
- **THEN** it shows no bar and no tooltip

### Requirement: Mark my pull requests that nothing blocks
A pull request under "My open pull requests" or "Assigned to me" SHALL be ready to move on when it has no merge conflicts, its checks passed, and it is either a draft, or approved, or one nobody has reviewed or been asked to.

#### Scenario: Approved pull request
- **WHEN** a pull request of mine is approved, its checks passed, it is not a draft and has no merge conflicts
- **THEN** its card is marked and the tooltip reads "Approved and the checks passed - ready to merge"

#### Scenario: Pull request nobody reviews
- **WHEN** a pull request of mine has passing checks, is not a draft, has no merge conflicts, and nobody has reviewed it or been asked to
- **THEN** its card is marked and the tooltip tells me to add a reviewer or merge

#### Scenario: Pull request that something blocks
- **WHEN** a pull request of mine has merge conflicts, has checks that are running, failed or missing, has a review pending or has changes requested
- **THEN** its card is not marked

#### Scenario: Draft pull request with passing checks
- **WHEN** a pull request of mine is a draft, its checks passed and it has no merge conflicts
- **THEN** its card is marked and the tooltip asks whether to mark it ready for review

#### Scenario: Draft pull request that something blocks
- **WHEN** a pull request of mine is a draft and has merge conflicts or checks that are running, failed or missing
- **THEN** its card is not marked

#### Scenario: Assigned pull request
- **WHEN** a pull request by someone else is under "Assigned to me", approved, with passing checks, not a draft and no merge conflicts
- **THEN** its card is marked like one of my own

#### Scenario: Pull request awaiting my review
- **WHEN** a pull request is under "Awaiting my review"
- **THEN** its card is not marked

### Requirement: Mark my Jira issues that are behind their pull requests
An issue under "Jira: assigned to me" SHALL be ready to move on when it is in a status before "Code Review" and a pull request that is not a draft mentions it, or when it is in a status before "Ready for Test" and at least one pull request that mentions it is merged and none is open or a draft. An issue in "Test NOK", in a status outside the workflow, or without a count of its pull requests SHALL NOT be ready.

#### Scenario: Open pull request on an early issue
- **WHEN** an issue assigned to me is in "Open", "To Do", "Ready for grooming", "Ready for dev", "In design" or "In Progress" and a pull request that is not a draft mentions it
- **THEN** its card is marked and the tooltip asks whether to move it to "Code Review"

#### Scenario: Merged pull requests on an unfinished issue
- **WHEN** an issue assigned to me is in a status before "Ready for Test" other than "Test NOK", at least one pull request that mentions it is merged, and none is open or a draft
- **THEN** its card is marked and the tooltip asks whether to move it to "Ready for Test"

#### Scenario: Issue that is not ready
- **WHEN** an issue is in "Test NOK", in a status the extension does not know, or has only a draft pull request
- **THEN** its card is not marked

#### Scenario: Issue under my filter
- **WHEN** an issue is under "Jira: my filter"
- **THEN** its card is not marked

### Requirement: Mark my Jira issues in Code Review that should move on
An issue under "Jira: assigned to me" in "Code Review" SHALL be ready to move on when it has at least one open pull request, none is a draft and every open one is approved, or when no pull request mentions it. Pull requests that are merged do not stop the first case.

#### Scenario: Every open pull request approved
- **WHEN** an issue in "Code Review" has two open pull requests, both approved with passing checks and no merge conflicts, and no draft
- **THEN** its card is marked and the tooltip asks whether to move it to "Waiting to Merge"

#### Scenario: A pull request not yet approved
- **WHEN** an issue in "Code Review" has two open pull requests and only one is approved, or it also has a draft pull request
- **THEN** its card is not marked

#### Scenario: No pull request
- **WHEN** an issue in "Code Review" has no open, draft or merged pull request mentioning it
- **THEN** its card is marked and the tooltip says that no pull request mentions it and asks to open one

#### Scenario: Pull requests could not be counted
- **WHEN** an issue is in "Code Review" and the pull requests could not be counted
- **THEN** its card is not marked

#### Scenario: Other status without a pull request
- **WHEN** an issue in "In Progress" or "Waiting to Merge" has no pull request
- **THEN** its card is not marked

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

### Requirement: Show watched workflows below the pull requests
The GitHub column SHALL end with a "GitHub Actions" section that shows its count and one row for each watched workflow: a chip with the state of the latest run, the repository name without its owner, the workflow name as a link to the page listing the workflow's runs, and how long ago the latest run started or ended. A row with a latest run SHALL also have a "Latest run" link, shown only while the pointer is over the row or the link has keyboard focus.

#### Scenario: Passing workflow
- **WHEN** the latest run of `cicd.yml` in `Acme/Widgets` passed 2 hours ago and the workflow is named "CI/CD"
- **THEN** its row shows a green "Passed" chip, "Widgets", the link "CI/CD" and "ended 2h ago", and no owner

#### Scenario: Run in progress
- **WHEN** the latest run started 5 minutes ago and is still running or queued
- **THEN** the row reads "started 5m ago" and a finished run reads "ended" with its age instead

#### Scenario: Open the latest run
- **WHEN** the user hovers a row whose workflow has a latest run and follows "Latest run"
- **THEN** that run opens in a new tab, and the workflow name opens the page listing all the workflow's runs instead

#### Scenario: Chip colors
- **WHEN** the latest run passed, failed, is running or queued, or was cancelled, skipped or absent
- **THEN** the chip reads Passed in green, Failed in red, Running or Queued in amber, and Cancelled, Skipped or No runs in neutral

#### Scenario: Workflow cannot be read
- **WHEN** a workflow could not be read
- **THEN** its row shows a red "Unavailable" chip, its file name and the message

#### Scenario: Status not yet arrived
- **WHEN** the user has just added a workflow and its status has not arrived yet
- **THEN** its row is shown at once with a "Loading..." chip

### Requirement: Add and remove watched workflows on the dashboard
The "GitHub Actions" heading SHALL have a "+" button that reveals a field for a workflow address with an Add button, and hides it again when pressed a second time or after a workflow is added. Each row SHALL have a button to stop watching it, and the section SHALL show "No workflows watched yet." when the list is empty.

#### Scenario: Field hidden by default
- **WHEN** the dashboard is opened
- **THEN** no address field is shown until the user presses "+"

#### Scenario: Workflow added
- **WHEN** the user adds a valid workflow address
- **THEN** the field is hidden again

#### Scenario: Invalid address
- **WHEN** the user submits an address that is not a workflow address
- **THEN** the section shows a message and the list is unchanged

#### Scenario: Remove
- **WHEN** the user presses the button to stop watching a workflow
- **THEN** its row disappears at once

#### Scenario: Button position while loading
- **WHEN** a row is shown before its status has arrived, or its workflow has no run
- **THEN** the button to stop watching it is at the right edge of the row, where it stays once the status arrives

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

### Requirement: Show the extension version
The dashboard SHALL show the installed version of the extension in muted text at the bottom of the page, as a link that opens the release notes in a new tab. A released build, whose version ends in its build number, SHALL link to the notes of its own release; any other build SHALL link to the list of releases.

#### Scenario: Released build
- **WHEN** the installed version is "0.6.0.11"
- **THEN** the bottom of the page reads "v0.6.0.11" and pressing it opens the notes of the release "v0.6.0.11" in a new tab

#### Scenario: Local build
- **WHEN** the installed version is "0.6.0"
- **THEN** the bottom of the page reads "v0.6.0" and pressing it opens the list of releases in a new tab
