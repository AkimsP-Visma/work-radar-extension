# dashboard Specification

## Purpose
Defines the full-page Work Radar dashboard that lists pull requests and Jira issues in one place, so the user can see everything that concerns them on a wide screen.

## Requirements

### Requirement: Show the sections in two columns
The dashboard SHALL show the sections "Awaiting my review", "My open pull requests" and "Assigned to me" in a GitHub column, and "Jira: assigned to me" and "Jira: my filter" in a Jira column, each with a heading that shows its item count.

#### Scenario: Wide window
ID: S-EPBVH4
- **WHEN** the window is wide enough for each column to be at least 560 px and narrower than 2400 px
- **THEN** the GitHub column is on the left and the Jira column is on the right, side by side

#### Scenario: Very wide window
ID: S-D565A6
- **WHEN** the window is at least 2400 px wide and the calendar is turned on
- **THEN** the GitHub column, the Jira column and the meetings column are side by side in that order

#### Scenario: Narrow window
ID: S-KN8Y8J
- **WHEN** the window is too narrow for two columns of 560 px
- **THEN** the GitHub column is shown above the Jira column

#### Scenario: Empty section
ID: S-SE9WJE
- **WHEN** "Awaiting my review", "My open pull requests" or "Jira: assigned to me" has no items
- **THEN** it shows "Nothing here."

#### Scenario: No filter results
ID: S-HG2KTQ
- **WHEN** the Jira filter has no results, or no filter is configured
- **THEN** the "Jira: my filter" section is not shown at all

#### Scenario: No pull requests assigned
ID: S-Q07K97
- **WHEN** no open pull request is assigned to the token's owner
- **THEN** the "Assigned to me" section is not shown at all

#### Scenario: Position of the assigned section
ID: S-74JEJF
- **WHEN** pull requests are assigned to the token's owner
- **THEN** "Assigned to me" is listed between "My open pull requests" and "GitHub Actions"

### Requirement: Describe a pull request on its card
A pull request card SHALL show the title as a link that opens the pull request in a new tab, the repository and number, the author, the time since it was opened, and chips for draft status and labels. Its review status, check state and merge conflicts SHALL be shown as icon-and-text indicators in a column on the right of the card, apart from the chips.

#### Scenario: Review status indicator
ID: S-6DMCES
- **WHEN** a pull request is approved, has changes requested or has a review pending
- **THEN** the indicator reads "Approved" with a check icon in green, "Changes requested" with a cross icon in red or "Review pending" with a clock icon in amber

#### Scenario: No review status
ID: S-DXFV59
- **WHEN** a pull request has no review status
- **THEN** no review indicator is shown

#### Scenario: Check state indicator
ID: S-ZV9EJW
- **WHEN** the latest checks passed, failed or errored, are running or are expected
- **THEN** the indicator reads "Checks passed" with a check icon in green, "Checks failed" or "Checks errored" with a cross icon in red, "Checks running" or "Checks expected" with a clock icon in amber

#### Scenario: Merge conflicts indicator
ID: S-B23Q7T
- **WHEN** a pull request has merge conflicts
- **THEN** a red "Merge conflicts" indicator with a warning icon is shown below the review and check indicators

#### Scenario: No merge conflicts
ID: S-VN5BK9
- **WHEN** a pull request has no merge conflicts or GitHub has not yet worked out whether it has
- **THEN** no merge conflicts indicator is shown

#### Scenario: Draft
ID: S-ZWEQYZ
- **WHEN** a pull request is a draft
- **THEN** a "Draft" chip is shown

### Requirement: Describe a Jira issue on its card
A Jira card SHALL show the summary as a link that opens the issue in a new tab, the key, the issue type, the time since it was last updated, and chips for the status, the priority when there is one, and the labels.

#### Scenario: No priority
ID: S-FGZDA2
- **WHEN** an issue has no priority
- **THEN** no priority chip is shown

#### Scenario: Flagged issue
ID: S-6ZA3ZG
- **WHEN** an issue is flagged in Jira
- **THEN** its card has a #221f16 background and a #7d520f border in the dark theme and an orange "Flagged" indicator with a flag icon on the right

#### Scenario: Issue that is not flagged
ID: S-M4T286
- **WHEN** an issue is not flagged
- **THEN** its card has the normal background and no flag indicator

### Requirement: Group Jira issues by status
Each Jira section SHALL group its issues under a heading that shows the status and the number of issues in it. Issues SHALL keep their incoming order inside a group, status names SHALL be matched ignoring letter case, and a status without issues SHALL NOT be shown.

#### Scenario: Order inside a group
ID: S-N7M0K0
- **WHEN** three In Progress issues arrive in the order A-1, A-3, A-4
- **THEN** they are shown in that order under the In Progress heading

#### Scenario: Different letter case
ID: S-NMW3NH
- **WHEN** one issue is in "PO ACCEPTANCE" and another in "po acceptance"
- **THEN** both are shown under one group

#### Scenario: Status without issues
ID: S-6CNWVQ
- **WHEN** no issue is in "Testing"
- **THEN** no "Testing" heading is shown

### Requirement: Order status groups by the workflow
Status groups SHALL follow the workflow order Open, To Do, Ready for grooming, Ready for dev, In design, Test NOK, In Progress, Awaiting Support, Code Review, Waiting to Merge, Ready for Test, Testing, PO ACCEPTANCE. A status outside that list SHALL come after the listed ones, in the order it first appears.

#### Scenario: Workflow order
ID: S-N64SA2
- **WHEN** the assigned issues are in the statuses Testing, Open and Code Review, in that order
- **THEN** the groups appear as Open, Code Review, Testing

#### Scenario: Status outside the workflow
ID: S-KE290B
- **WHEN** an issue is in a status such as "Blocked" that is not in the list
- **THEN** its group appears after every group from the list

### Requirement: Color Jira statuses
Each status of the workflow SHALL have its own color, used as the border and a light tint of the status chip on a card and of the chip in the group heading, with the theme's text color kept. A status outside the workflow SHALL use a neutral border.

#### Scenario: Known status
ID: S-649Z68
- **WHEN** an issue is in "Test NOK"
- **THEN** its card chip and its group heading chip share one color that no other workflow status has

#### Scenario: Unknown status
ID: S-BYQ5GB
- **WHEN** an issue is in a status outside the workflow
- **THEN** its chips have a neutral border and no tint

### Requirement: Collapse Jira status groups
Each Jira status heading SHALL be a control that hides or shows the issues of its group, leaving the heading with its count visible. A collapsed status SHALL stay collapsed in both Jira sections, after a refresh, after the dashboard is reloaded and after the browser is restarted, and every status SHALL start expanded.

#### Scenario: Collapse a group
ID: S-CQF34Y
- **WHEN** the user activates the "Testing" heading
- **THEN** the Testing issues are hidden, the heading with its count stays, and activating it again shows them

#### Scenario: Both sections
ID: S-52NZKP
- **WHEN** "Testing" is collapsed in "Jira: assigned to me"
- **THEN** it is also collapsed in "Jira: my filter"

#### Scenario: Reload
ID: S-3Z2V4V
- **WHEN** the dashboard is reloaded after "Testing" was collapsed
- **THEN** the Testing group is still collapsed

#### Scenario: Different letter case
ID: S-A4FW37
- **WHEN** "PO ACCEPTANCE" is collapsed and an issue arrives in "po acceptance"
- **THEN** that issue is hidden too

### Requirement: Change a Jira issue's status from its card
The status on a Jira card SHALL be a control. Activating it SHALL show the statuses Jira allows the issue to move to, and picking one SHALL move the issue and refresh the dashboard so the card appears in its new group. When the move fails, the card SHALL show the failure message and the issue SHALL stay where it was.

#### Scenario: Pick a status
ID: S-KKMXVM
- **WHEN** the user activates the status of an issue and picks "In Progress"
- **THEN** the issue is moved in Jira and, after the refresh, appears in the "In Progress" group

#### Scenario: No moves
ID: S-3C20BY
- **WHEN** Jira offers no moves for the issue
- **THEN** the card says "No moves available."

#### Scenario: Move fails
ID: S-XTNZZH
- **WHEN** Jira refuses the move
- **THEN** the card shows Jira's message and the issue keeps its status

### Requirement: Show the pull requests linked to a Jira issue
A Jira card SHALL show a chip for each of "open", "draft" and "merged" that has at least one pull request mentioning the issue key, with its count, and SHALL show no chip for a state with none or for closed pull requests.

#### Scenario: Open and merged
ID: S-YFFYRV
- **WHEN** an issue has 2 open and 1 merged pull requests
- **THEN** its card shows "2 open PRs" and "1 merged PR" and no draft chip

#### Scenario: None
ID: S-AV5GNR
- **WHEN** no pull request mentions the issue
- **THEN** the card shows no pull request chip

### Requirement: Mark what is ready to move on
A card that is ready to move on SHALL show a glowing cyan bar along its left edge, and hovering the card SHALL show a tooltip that says why. The mark SHALL NOT change the badge count, the notifications or the order of the cards.

#### Scenario: Reduced motion
ID: S-3JSA1C
- **WHEN** the system asks for reduced motion
- **THEN** the glow on the bar still moves

#### Scenario: Not ready
ID: S-HZ40TS
- **WHEN** a card is not ready to move on
- **THEN** it shows no bar and no tooltip

### Requirement: Mark my pull requests that nothing blocks
A pull request under "My open pull requests" or "Assigned to me" SHALL be ready to move on when it has no merge conflicts, its checks passed, and it is either a draft, or approved, or one nobody has reviewed or been asked to.

#### Scenario: Approved pull request
ID: S-VPY40P
- **WHEN** a pull request of mine is approved, its checks passed, it is not a draft and has no merge conflicts
- **THEN** its card is marked and the tooltip reads "Approved and the checks passed - ready to merge"

#### Scenario: Pull request nobody reviews
ID: S-B6ZR2B
- **WHEN** a pull request of mine has passing checks, is not a draft, has no merge conflicts, and nobody has reviewed it or been asked to
- **THEN** its card is marked and the tooltip tells me to add a reviewer or merge

#### Scenario: Pull request that something blocks
ID: S-2C2N3M
- **WHEN** a pull request of mine has merge conflicts, has checks that are running, failed or missing, has a review pending or has changes requested
- **THEN** its card is not marked

#### Scenario: Draft pull request with passing checks
ID: S-XD824M
- **WHEN** a pull request of mine is a draft, its checks passed and it has no merge conflicts
- **THEN** its card is marked and the tooltip asks whether to mark it ready for review

#### Scenario: Draft pull request that something blocks
ID: S-2NZQ5G
- **WHEN** a pull request of mine is a draft and has merge conflicts or checks that are running, failed or missing
- **THEN** its card is not marked

#### Scenario: Assigned pull request
ID: S-GK0C4Y
- **WHEN** a pull request by someone else is under "Assigned to me", approved, with passing checks, not a draft and no merge conflicts
- **THEN** its card is marked like one of my own

#### Scenario: Pull request awaiting my review
ID: S-FEGXQT
- **WHEN** a pull request is under "Awaiting my review"
- **THEN** its card is not marked

### Requirement: Mark my Jira issues that are behind their pull requests
An issue under "Jira: assigned to me" SHALL be ready to move on when it is in a status before "Code Review" and a pull request that is not a draft mentions it, or when it is in a status before "Ready for Test" and at least one pull request that mentions it is merged and none is open or a draft. An issue in "Test NOK", in a status outside the workflow, or without a count of its pull requests SHALL NOT be ready.

#### Scenario: Open pull request on an early issue
ID: S-0H948Q
- **WHEN** an issue assigned to me is in "Open", "To Do", "Ready for grooming", "Ready for dev", "In design" or "In Progress" and a pull request that is not a draft mentions it
- **THEN** its card is marked and the tooltip asks whether to move it to "Code Review"

#### Scenario: Merged pull requests on an unfinished issue
ID: S-QJ8XY3
- **WHEN** an issue assigned to me is in a status before "Ready for Test" other than "Test NOK", at least one pull request that mentions it is merged, and none is open or a draft
- **THEN** its card is marked and the tooltip asks whether to move it to "Ready for Test"

#### Scenario: Issue that is not ready
ID: S-K3F94A
- **WHEN** an issue is in "Test NOK", in a status the extension does not know, or has only a draft pull request
- **THEN** its card is not marked

#### Scenario: Issue under my filter
ID: S-A0468Y
- **WHEN** an issue is under "Jira: my filter"
- **THEN** its card is not marked

### Requirement: Mark my Jira issues in Code Review that should move on
An issue under "Jira: assigned to me" in "Code Review" SHALL be ready to move on when it has at least one open pull request, none is a draft and every open one is approved, or when no pull request mentions it. Pull requests that are merged do not stop the first case.

#### Scenario: Every open pull request approved
ID: S-V9NW8C
- **WHEN** an issue in "Code Review" has two open pull requests, both approved with passing checks and no merge conflicts, and no draft
- **THEN** its card is marked and the tooltip asks whether to move it to "Waiting to Merge"

#### Scenario: A pull request not yet approved
ID: S-SNG488
- **WHEN** an issue in "Code Review" has two open pull requests and only one is approved, or it also has a draft pull request
- **THEN** its card is not marked

#### Scenario: No pull request
ID: S-8GBVAD
- **WHEN** an issue in "Code Review" has no open, draft or merged pull request mentioning it
- **THEN** its card is marked and the tooltip says that no pull request mentions it and asks to open one

#### Scenario: Pull requests could not be counted
ID: S-2NMRXE
- **WHEN** an issue is in "Code Review" and the pull requests could not be counted
- **THEN** its card is not marked

#### Scenario: Other status without a pull request
ID: S-0E46KF
- **WHEN** an issue in "In Progress" or "Waiting to Merge" has no pull request
- **THEN** its card is not marked

### Requirement: Color GitHub labels
A GitHub label chip SHALL use the label's GitHub color for its border and as a light tint of its background, and SHALL keep the theme's text color. A label without a color, and every Jira label, SHALL use a neutral border.

#### Scenario: Colored label
ID: S-Q5EM0S
- **WHEN** a label has the color `#d73a4a`
- **THEN** its chip has a border in that color and a faint tint of it behind readable text

### Requirement: Show times as short ages
An age SHALL be shown in minutes below one hour, in hours below one day and in days from then on, written as `30m`, `7h` or `4d`, and SHALL never be negative.

#### Scenario: Examples
ID: S-3CQQRH
- **WHEN** an item was created 30 minutes, 7 hours or 4 days ago
- **THEN** its age reads `30m`, `7h` or `4d`

### Requirement: Show a failed source's message in place of its sections
When a source failed, its column SHALL show the failure message, headed by the source name, instead of its sections, and SHALL NOT show items from an earlier refresh. The other column SHALL be unaffected.

#### Scenario: Jira fails
ID: S-5Z1C0J
- **WHEN** the snapshot records that Jira failed with a message
- **THEN** the Jira column shows the heading "Jira" and the message, without section headings or "Nothing here.", and the GitHub column shows its sections as usual

#### Scenario: A source recovers
ID: S-EMRQZ0
- **WHEN** a refresh after a failure succeeds
- **THEN** the column shows its sections again

### Requirement: Show watched workflows below the pull requests
The GitHub column SHALL end with a "GitHub Actions" section that shows its count and one row for each watched workflow: a chip with the state of the latest run, the repository name without its owner, the workflow name as a link to the page listing the workflow's runs, and how long ago the latest run started or ended. A row with a latest run SHALL also have a "Latest run" link, shown only while the pointer is over the row or the link has keyboard focus.

#### Scenario: Passing workflow
ID: S-FRESX9
- **WHEN** the latest run of `cicd.yml` in `Acme/Widgets` passed 2 hours ago and the workflow is named "CI/CD"
- **THEN** its row shows a green "Passed" chip, "Widgets", the link "CI/CD" and "ended 2h ago", and no owner

#### Scenario: Run in progress
ID: S-C4CY4F
- **WHEN** the latest run started 5 minutes ago and is still running or queued
- **THEN** the row reads "started 5m ago" and a finished run reads "ended" with its age instead

#### Scenario: Open the latest run
ID: S-3PXR60
- **WHEN** the user hovers a row whose workflow has a latest run and follows "Latest run"
- **THEN** that run opens in a new tab, and the workflow name opens the page listing all the workflow's runs instead

#### Scenario: Chip colors
ID: S-7F8GDE
- **WHEN** the latest run passed, failed, is running or queued, or was cancelled, skipped or absent
- **THEN** the chip reads Passed in green, Failed in red, Running or Queued in amber, and Cancelled, Skipped or No runs in neutral

#### Scenario: Workflow cannot be read
ID: S-CST167
- **WHEN** a workflow could not be read
- **THEN** its row shows a red "Unavailable" chip, its file name and the message

#### Scenario: Status not yet arrived
ID: S-FKE5Q7
- **WHEN** the user has just added a workflow and its status has not arrived yet
- **THEN** its row is shown at once with a "Loading..." chip

### Requirement: Add and remove watched workflows on the dashboard
The "GitHub Actions" heading SHALL have a "+" button that reveals a field for a workflow address with an Add button, and hides it again when pressed a second time or after a workflow is added. Each row SHALL have a button to stop watching it, and the section SHALL show "No workflows watched yet." when the list is empty.

#### Scenario: Field hidden by default
ID: S-MFZ66T
- **WHEN** the dashboard is opened
- **THEN** no address field is shown until the user presses "+"

#### Scenario: Workflow added
ID: S-9NXKKR
- **WHEN** the user adds a valid workflow address
- **THEN** the field is hidden again

#### Scenario: Invalid address
ID: S-7MJV57
- **WHEN** the user submits an address that is not a workflow address
- **THEN** the section shows a message and the list is unchanged

#### Scenario: Remove
ID: S-49DZ7Z
- **WHEN** the user presses the button to stop watching a workflow
- **THEN** its row disappears at once

#### Scenario: Button position while loading
ID: S-SFKBMQ
- **WHEN** a row is shown before its status has arrived, or its workflow has no run
- **THEN** the button to stop watching it is at the right edge of the row, where it stays once the status arrives

### Requirement: Show freshness and refresh
The header SHALL show how long ago the data was refreshed and a Refresh button that is disabled and reads "Refreshing..." while a refresh runs.

#### Scenario: Before the first refresh
ID: S-TQ2BFT
- **WHEN** no snapshot has been stored yet
- **THEN** the dashboard shows "Nothing loaded yet."

### Requirement: Update without a reload
The dashboard SHALL show a newly stored snapshot without the user reloading the page.

#### Scenario: Background refresh
ID: S-4RT40W
- **WHEN** a background refresh stores a new snapshot while the dashboard is open
- **THEN** the sections update in place

### Requirement: Show the extension version
The dashboard SHALL show the installed version of the extension in muted text at the bottom of the page, as a link that opens the release notes in a new tab. A released build, whose version ends in its build number, SHALL link to the notes of its own release; any other build SHALL link to the list of releases.

#### Scenario: Released build
ID: S-JHFXFZ
- **WHEN** the installed version is "0.6.0.11"
- **THEN** the bottom of the page reads "v0.6.0.11" and pressing it opens the notes of the release "v0.6.0.11" in a new tab

#### Scenario: Local build
ID: S-4J54QK
- **WHEN** the installed version is "0.6.0"
- **THEN** the bottom of the page reads "v0.6.0" and pressing it opens the list of releases in a new tab

### Requirement: Show today's meetings in a strip above the columns
When the calendar is turned on and the window is narrower than 2400 px, the dashboard SHALL show a "Today" strip across the full width, between the header and the columns, with one card per meeting in order of start time. The strip SHALL scroll sideways when the cards do not fit, and SHALL NOT be shown when the calendar is turned off.

#### Scenario: Normal monitor
ID: S-K436SY
- **WHEN** the window is 1920 px wide and today has meetings
- **THEN** the meeting cards are shown in one row above the GitHub and Jira columns

#### Scenario: More meetings than fit
ID: S-D0H2K9
- **WHEN** the meeting cards are wider together than the strip
- **THEN** the strip scrolls sideways and the page does not

#### Scenario: No meetings
ID: S-MQ3Z2E
- **WHEN** today has no meetings
- **THEN** the strip reads "No meetings today."

#### Scenario: Calendar turned off
ID: S-Q1R0ZA
- **WHEN** the calendar is turned off
- **THEN** no strip and no meetings column is shown

### Requirement: Show that the meetings are loading
When the calendar is turned on and no meetings have been read since it was turned on, the strip, or the meetings column on a very wide window, SHALL show "Loading meetings..." with animated placeholder cards in place of the meeting cards.

#### Scenario: Loading in the strip
ID: S-8KNJPB
- **WHEN** the dashboard opens on a 1920 px window before the first calendar refresh is complete
- **THEN** the strip reads "Loading meetings..."

#### Scenario: Loading in the column
ID: S-11MQ2M
- **WHEN** the dashboard opens on a 3440 px window before the first calendar refresh is complete
- **THEN** the meetings column reads "Loading meetings..."

#### Scenario: Calendar turned off while loading
ID: S-Q7WJ2Y
- **WHEN** the calendar is turned off
- **THEN** no loading text is shown

### Requirement: Open the strip at the current meeting
When the dashboard opens, the strip SHALL be scrolled so that its first fully visible card is the earliest meeting that has not ended. When all meetings fit without scrolling, the strip SHALL NOT be scrolled. The user SHALL be able to scroll left to the meetings that ended.

#### Scenario: Meetings already ended
ID: S-MCKXYQ
- **WHEN** the dashboard opens at 13:10 and five of nine meetings ended before 13:00
- **THEN** the first visible card is the earliest meeting that has not ended, and the five that ended are to its left

#### Scenario: Everything fits
ID: S-SBNAB9
- **WHEN** all of today's meeting cards fit in the strip
- **THEN** all of them are visible, including the ones that ended

#### Scenario: Every meeting ended
ID: S-BRXQGC
- **WHEN** every meeting of the day has ended
- **THEN** the strip is scrolled to its end and the last meeting is visible

#### Scenario: Strip updated by a refresh
ID: S-S87V6D
- **WHEN** a refresh updates the meetings after the user scrolled the strip
- **THEN** the strip keeps the user's scroll position

### Requirement: Show today's meetings in a third column on a very wide window
When the calendar is turned on and the window is at least 2400 px wide, the dashboard SHALL show the meetings in a "Today" column on the right of the Jira column, as one vertical list of cards in order of start time, and SHALL NOT show the strip. The list SHALL NOT have a scroll area of its own.

#### Scenario: Ultrawide monitor
ID: S-7GH98D
- **WHEN** the window is 3440 px wide
- **THEN** all of today's meetings are listed in the right column and no strip is shown

#### Scenario: Window made narrower
ID: S-RYGQ9Y
- **WHEN** the window is resized from 3440 px to 1920 px
- **THEN** the column disappears and the strip appears

### Requirement: Describe a meeting on its card
A meeting card SHALL show the start and end time, the title, the room when there is one, and a note that reads "in 12m" before the meeting starts, "ends in 20m" while it runs and nothing after it ends. A meeting with a Google Meet address SHALL have one Join button, with a video icon and the word "Join", that opens the Meet address in a new browser window. The button is shown only while the pointer is on the card or the keyboard focus is in it.

#### Scenario: Meeting with a room and Meet
ID: S-0FE1J1
- **WHEN** a meeting from 10:30 to 11:00 has the room "Riga 4.2" and a Meet address, and it is 10:18
- **THEN** the card shows "10:30-11:00", the title, "Riga 4.2" and "in 12m"

#### Scenario: Join
ID: S-SNDYSX
- **WHEN** the user presses Join
- **THEN** the Meet address opens in a new browser window and the dashboard stays open

#### Scenario: Meeting without Meet
ID: S-WF33TH
- **WHEN** a meeting has no Meet address
- **THEN** its card has no Join button

#### Scenario: Pointer not on the card
ID: S-E6WW3J
- **WHEN** a meeting has a Meet address and the pointer is not on its card
- **THEN** its card shows no Join button

### Requirement: Color meetings by time
A meeting card SHALL have a grey accent after the meeting ended, a green accent while it runs and a blue accent before it starts. A meeting that starts in 5 minutes or less SHALL have the green accent with a slow pulse. The accent SHALL change with the clock, without a refresh or a reload.

#### Scenario: Ended
ID: S-B14TSA
- **WHEN** a meeting ended
- **THEN** its card has a grey accent

#### Scenario: Running
ID: S-1MTP6Z
- **WHEN** a meeting runs now
- **THEN** its card has a green accent

#### Scenario: Coming
ID: S-7CX5M2
- **WHEN** a meeting starts in more than 5 minutes
- **THEN** its card has a blue accent

#### Scenario: Starting soon
ID: S-C50FTW
- **WHEN** a meeting starts in 4 minutes
- **THEN** its card has a pulsing green accent

#### Scenario: Meeting starts while the page is open
ID: S-E8PHBJ
- **WHEN** the dashboard stays open past a meeting's start time
- **THEN** the card changes from blue to green within one minute, without a refresh

### Requirement: Show my response on a meeting card
A meeting card SHALL show the user's response by its fill, in the manner of Google Calendar: a solid fill when accepted, an outline on the page background when not answered, diagonal stripes when tentative, and a dashed outline with a faded, struck-through title when declined. A declined card SHALL look different from an ended card.

#### Scenario: Accepted
ID: S-N87R1F
- **WHEN** the user accepted a meeting
- **THEN** its card has a solid fill in its accent color

#### Scenario: Not answered
ID: S-2WRBNG
- **WHEN** the user has not answered a meeting
- **THEN** its card has an outline in its accent color and no fill

#### Scenario: Tentative
ID: S-RMWC2P
- **WHEN** the user answered "Maybe"
- **THEN** its card has diagonal stripes in its accent color

#### Scenario: Declined
ID: S-9S8D4K
- **WHEN** the user declined a meeting
- **THEN** its card has a dashed outline and a struck-through, faded title

### Requirement: Answer an invitation from the dashboard
A card of a meeting the user has not answered SHALL show Yes, Maybe and No buttons, unless the user organizes it. Pressing one SHALL answer the invitation with "accepted", "tentative" or "declined", and the card SHALL show the new fill after the refresh. When the answer fails, the card SHALL show the failure message.

#### Scenario: Accept from the card
ID: S-GXMXMV
- **WHEN** the user presses Yes on a meeting that was not answered
- **THEN** after the refresh the card has a solid fill and no answer buttons

#### Scenario: Answered meeting
ID: S-VW0E8G
- **WHEN** the user already answered a meeting and the pointer is not on its card
- **THEN** its card shows no answer buttons

#### Scenario: Answer fails
ID: S-N33A1J
- **WHEN** Google refuses the answer
- **THEN** the card shows the failure message and keeps its fill

### Requirement: Show all card actions while the pointer is on a card
While the pointer is on a meeting card, or the keyboard focus is in it, the card SHALL show a Join button when the meeting has a Meet address, also after it ended, and Yes, Maybe and No buttons that show the current response when the user is invited and does not organize it. These buttons MAY cover the end of the card's text. A card that shows both the Join button and the answer buttons SHALL be tall enough that the two do not overlap, and the left part of the card SHALL stay free, so that a click there opens the meeting's details.

#### Scenario: Join on an ended meeting
ID: S-QYG3T6
- **WHEN** the pointer is on the card of an ended meeting with a Meet address
- **THEN** the card shows a Join button

#### Scenario: Change an answer from the card
ID: S-9P3VMB
- **WHEN** the pointer is on the card of an accepted meeting
- **THEN** the card shows Yes, Maybe and No, with Yes marked as chosen

#### Scenario: Own meeting on hover
ID: S-5GHDC9
- **WHEN** the pointer is on the card of a meeting the user organizes
- **THEN** the card shows no answer buttons

#### Scenario: Open details on hover
ID: S-7Y0GAY
- **WHEN** the pointer is on a card and the user clicks its time
- **THEN** the meeting's details open

### Requirement: Show a meeting's details
Activating a meeting card, apart from its buttons, SHALL open an overlay with the title, the date and time, the room, the organizer, the description, a Join button when the meeting has a Meet address, an "Open in Google Calendar" link that opens the event in a new tab, and Yes, Maybe and No buttons that show the current response when the user is invited and does not organize it. Escape, a close button and a click outside SHALL close the overlay.

#### Scenario: Open details
ID: S-T78D0F
- **WHEN** the user activates a meeting card
- **THEN** the overlay shows the meeting's organizer and description

#### Scenario: Change an answer
ID: S-X1PDKA
- **WHEN** the user presses No in the overlay of an accepted meeting
- **THEN** the meeting is declined and, after the refresh, its card has the declined look

#### Scenario: Close with Escape
ID: S-4ZXTB3
- **WHEN** the overlay is open and the user presses Escape
- **THEN** the overlay closes

#### Scenario: Buttons on the card
ID: S-QZKJMT
- **WHEN** the user presses Join on a card
- **THEN** no overlay opens

### Requirement: Show a meeting description as text with links
A meeting description SHALL be shown as plain text that keeps its line breaks, with web addresses as links that open in a new tab. Other markup in the description SHALL NOT be interpreted.

#### Scenario: Line breaks and a link
ID: S-5KYFXK
- **WHEN** a description has two lines and the second contains `https://example.com/agenda`
- **THEN** the overlay shows two lines and the address is a link that opens in a new tab

#### Scenario: Markup in a description
ID: S-0ANPRE
- **WHEN** a description contains `<img src=x onerror=alert(1)>`
- **THEN** the text is shown and nothing is executed

### Requirement: Show the calendar failure in place of the meetings
When the calendar failed, the strip or the meetings column SHALL show the failure message instead of the meeting cards. When the failure is a missing sign-in, it SHALL also show an "Open Google Calendar" link that opens `https://calendar.google.com` in a new tab. The GitHub and Jira columns SHALL be unaffected.

#### Scenario: Not signed in
ID: S-NVR11V
- **WHEN** the calendar failure is "Not signed in to Google Calendar."
- **THEN** the strip shows that message and an "Open Google Calendar" link

#### Scenario: Calendar unreadable
ID: S-6YTYS6
- **WHEN** the calendar failure starts with "Google Calendar could not be read."
- **THEN** the strip shows the message and no meeting cards

#### Scenario: Other columns
ID: S-1FCKDX
- **WHEN** the calendar failed and GitHub and Jira succeeded
- **THEN** the GitHub and Jira columns show their sections as usual
