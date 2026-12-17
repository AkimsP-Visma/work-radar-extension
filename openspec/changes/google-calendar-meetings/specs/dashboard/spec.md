## MODIFIED Requirements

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

## ADDED Requirements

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
A meeting card SHALL show the start and end time, the title, the room when there is one, and a note that reads "in 12m" before the meeting starts, "ends in 20m" while it runs and nothing after it ends. A meeting with a Google Meet address that has not ended SHALL have a Join button that opens the Meet address in a new browser window.

#### Scenario: Meeting with a room and Meet
ID: S-0FE1J1
- **WHEN** a meeting from 10:30 to 11:00 has the room "Riga 4.2" and a Meet address, and it is 10:18
- **THEN** the card shows "10:30-11:00", the title, "Riga 4.2", "in 12m" and a Join button

#### Scenario: Join
ID: S-SNDYSX
- **WHEN** the user presses Join
- **THEN** the Meet address opens in a new browser window and the dashboard stays open

#### Scenario: Meeting without Meet
ID: S-WF33TH
- **WHEN** a meeting has no Meet address
- **THEN** its card has no Join button

#### Scenario: Ended meeting
ID: S-E6WW3J
- **WHEN** a meeting has ended and the pointer is not on its card
- **THEN** its card has no Join button

### Requirement: Color meetings by time
A meeting card SHALL have a grey accent after the meeting ended, a green accent while it runs and a blue accent before it starts. A meeting that starts in 5 minutes or less SHALL have the green accent with a slow pulse and a prominent Join button. The accent SHALL change with the clock, without a refresh or a reload.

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
While the pointer is on a meeting card, or the keyboard focus is in it, the card SHALL show a Join button when the meeting has a Meet address, also after it ended, and Yes, Maybe and No buttons that show the current response when the user is invited and does not organize it. These buttons MAY cover the end of the card's text, the card SHALL keep its height, and the left part of the card SHALL stay free, so that a click there opens the meeting's details.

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
