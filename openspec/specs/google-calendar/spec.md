# google-calendar Specification

## Purpose
Today's Google Calendar meetings, read through the Google session the browser profile is signed in to: which events count as meetings, how recurring meetings are shown, what each meeting carries, the failures for a missing sign-in and an unreadable calendar, and answering an invitation.

## Requirements

### Requirement: Read today's meetings from the signed-in Google session
When the calendar is turned on, each refresh SHALL read the events of the current local day from the primary Google Calendar of the account whose address is saved as the Jira email, using the Google session that the browser profile is signed in to. It SHALL NOT ask for or store a Google password or token.

#### Scenario: Signed in
ID: S-D51PCE
- **WHEN** the browser profile is signed in to Google and the calendar is turned on
- **THEN** the snapshot holds the meetings of the current local day

#### Scenario: Day changes
ID: S-HVSDGG
- **WHEN** the first refresh after local midnight runs
- **THEN** the snapshot holds the meetings of the new day and none of the day before

#### Scenario: Calendar page without the answer token
ID: S-E2H566
- **WHEN** the Calendar page does not hold the token that answers need
- **THEN** the snapshot holds the meetings of the current local day

#### Scenario: Calendar turned off
ID: S-VX2GH5
- **WHEN** the calendar is turned off
- **THEN** no request goes to `calendar.google.com` and the snapshot holds no meetings and no calendar failure

#### Scenario: No email saved
ID: S-TZ2XR5
- **WHEN** the calendar is turned on and the Jira email is empty
- **THEN** no request goes to `calendar.google.com` and the calendar failure reads "Save your email in the settings to see your meetings."

### Requirement: Count only timed meetings
A meeting SHALL be an event with a start and an end time on the current local day. All-day events, out-of-office events and working-location events SHALL NOT be meetings. A declined event and an event without other guests SHALL be meetings.

#### Scenario: All-day event
ID: S-4Q42WW
- **WHEN** today has an all-day event
- **THEN** it is not in the meetings

#### Scenario: Out of office
ID: S-PCWGEN
- **WHEN** today has an out-of-office event from 16:00 to 18:00
- **THEN** it is not in the meetings

#### Scenario: Working location
ID: S-YW7DTT
- **WHEN** today has a working-location event "Home"
- **THEN** it is not in the meetings

#### Scenario: Declined meeting
ID: S-XMYGNA
- **WHEN** the user declined a meeting today
- **THEN** it is in the meetings with the response "declined"

#### Scenario: Event without guests
ID: S-90M704
- **WHEN** the user has an event without guests from 12:00 to 13:00 today
- **THEN** it is in the meetings

#### Scenario: Meeting across midnight
ID: S-420FQV
- **WHEN** a meeting started yesterday at 23:30 and ends today at 00:30
- **THEN** it is in today's meetings

### Requirement: Show each occurrence of a recurring meeting
An occurrence of a recurring meeting that falls on the current local day SHALL be a meeting at its own time. An occurrence that was moved SHALL be shown at its new time only, and an occurrence that was cancelled SHALL NOT be shown.

#### Scenario: Weekly meeting
ID: S-H3P7PD
- **WHEN** a meeting repeats every Thursday at 09:30 and today is Thursday
- **THEN** today's meetings contain it at 09:30

#### Scenario: Moved occurrence
ID: S-GZ35N3
- **WHEN** today's occurrence of a 09:30 series was moved to 11:00
- **THEN** today's meetings contain it at 11:00 and not at 09:30

#### Scenario: Cancelled occurrence
ID: S-W563D9
- **WHEN** today's occurrence of a series was cancelled
- **THEN** it is not in today's meetings

#### Scenario: Series that ended
ID: S-M8BRRM
- **WHEN** a series ended yesterday
- **THEN** it is not in today's meetings

### Requirement: Describe each meeting
Each meeting SHALL carry its title, start and end time, the room when one is booked or a location is set, the Google Meet address when there is one, the organizer's name and address, the description, the user's response and an address that opens the event in Google Calendar. The response SHALL be one of "accepted", "not answered", "tentative" and "declined"; for an event the user organizes, or one without guests, it SHALL be "accepted".

#### Scenario: Booked room
ID: S-9CF8QD
- **WHEN** a meeting has a booked room "Riga 4.2"
- **THEN** its room is "Riga 4.2"

#### Scenario: Location without a room
ID: S-NM9K91
- **WHEN** a meeting has no booked room and the location "Office kitchen"
- **THEN** its room is "Office kitchen"

#### Scenario: Not answered
ID: S-7XCHSP
- **WHEN** the user has not answered an invitation
- **THEN** the meeting's response is "not answered"

### Requirement: Report a missing Google sign-in
When Google answers that the browser profile is not signed in, the refresh SHALL record the calendar failure "Not signed in to Google Calendar." and no meetings.

#### Scenario: Signed out
ID: S-9K6AT0
- **WHEN** the browser profile is not signed in to Google
- **THEN** the calendar failure reads "Not signed in to Google Calendar."

#### Scenario: Signed in again
ID: S-SFPJ4K
- **WHEN** the user signs in to Google and the next refresh runs
- **THEN** the calendar failure is gone and the meetings are shown

### Requirement: Report an unreadable calendar
When Google Calendar answers with an error or with data that cannot be read, the refresh SHALL record the calendar failure "Google Calendar could not be read." followed by the reason, and no meetings. It SHALL NOT show meetings from an earlier refresh.

#### Scenario: Calendar error
ID: S-7HHQAB
- **WHEN** Google Calendar answers with an error
- **THEN** the calendar failure starts with "Google Calendar could not be read."

### Requirement: Answer an invitation
For a meeting the user is invited to and does not organize, the extension SHALL be able to answer the invitation with "accepted", "tentative" or "declined" for that occurrence only, and SHALL refresh after the answer. When Google refuses the answer or the answer cannot be sent, the meeting SHALL keep its response and the failure message SHALL be shown.

#### Scenario: Accept
ID: S-Q3MEH2
- **WHEN** the user accepts a meeting that was not answered
- **THEN** after the refresh its response is "accepted", and Google Calendar shows it accepted

#### Scenario: Occurrence of a series
ID: S-2BG5JS
- **WHEN** the user declines today's occurrence of a weekly meeting
- **THEN** only today's occurrence is declined

#### Scenario: Own meeting
ID: S-QH1J1D
- **WHEN** the user organizes a meeting
- **THEN** no answer can be given for it

#### Scenario: Answer refused
ID: S-HNDXE1
- **WHEN** Google refuses the answer
- **THEN** the meeting keeps its response and the failure message is shown

#### Scenario: Answer token missing
ID: S-VHD4D4
- **WHEN** the Calendar page does not hold the token that answers need
- **THEN** no answer is sent to Google
