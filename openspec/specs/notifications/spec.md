# notifications Specification

## Purpose
Defines the desktop notifications Work Radar raises when something new starts waiting on the user, so a review request or a failed test is noticed without looking at the toolbar.

## Requirements

### Requirement: Notify about newly waiting items
After a refresh, the extension SHALL show a desktop notification for each item that waits on the user and was not waiting after the previous successful refresh, that is a pull request awaiting my review or an assigned Jira issue in "Test NOK". The notification SHALL be titled with the reason ("Review requested" or the status name) and show the item's title.

#### Scenario: New review request
ID: S-KX7KXD
- **WHEN** a refresh finds a review request that the previous successful refresh did not
- **THEN** a notification titled "Review requested" shows the pull request title

#### Scenario: Ticket sent back
ID: S-16W7B8
- **WHEN** a refresh finds an assigned issue in "Test NOK" that was not waiting before
- **THEN** a notification titled "Test NOK" shows the issue summary

#### Scenario: Nothing new
ID: S-3SNHG4
- **WHEN** every waiting item was already waiting after the previous successful refresh
- **THEN** no notification is shown

#### Scenario: Returning item
ID: S-8J9YJB
- **WHEN** an item stopped waiting and later waits again
- **THEN** it is announced again

### Requirement: Stay quiet when the baseline is unknown
The extension SHALL NOT show a notification on the first refresh after installation, and SHALL NOT show one for a refresh in which GitHub or Jira failed. After a failed refresh it SHALL compare the next successful one with the last successful one.

#### Scenario: First refresh
ID: S-MCA2X5
- **WHEN** the first refresh finds three items waiting
- **THEN** no notification is shown and the three items count as already known

#### Scenario: Recovery after a failure
ID: S-5F0702
- **WHEN** GitHub fails for one refresh and the next refresh succeeds with the same waiting items as before the failure
- **THEN** no notification is shown

### Requirement: Summarize a burst
When more than three items are new in one refresh, the extension SHALL show one notification, "N new items wait on you", instead of one per item.

#### Scenario: Many at once
ID: S-8149V2
- **WHEN** five review requests are new in one refresh
- **THEN** one notification reads "5 new items wait on you"

### Requirement: Open the target on click
Clicking the notification of an item SHALL open that item in a new tab, and clicking the summary notification SHALL open the dashboard in a new tab. The notification SHALL then be cleared.

#### Scenario: Click an item
ID: S-9DCVCX
- **WHEN** the user clicks the notification of a pull request
- **THEN** the pull request opens in a new tab

### Requirement: Notification failures do not affect the refresh
When showing a notification fails, the extension SHALL log the failure and SHALL still store the snapshot and update the badge.

#### Scenario: Notifications blocked
ID: S-PW4EK6
- **WHEN** the operating system blocks notifications
- **THEN** the badge and snapshot are updated and the background console logs the failure
