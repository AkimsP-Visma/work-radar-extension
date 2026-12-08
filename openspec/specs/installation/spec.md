# installation Specification

## Purpose
Defines how Work Radar is installed on a teammate's machine and how it receives new versions, so that nobody has to build the extension or load it by hand.

## Requirements

### Requirement: Install with one script
The repository SHALL provide `install.ps1`, which makes Chrome install Work Radar by itself. It SHALL try the per-user policy first and, when that is not writable, SHALL ask for administrator rights and write the machine-wide policy instead. Running it again SHALL NOT add a second entry.

#### Scenario: First run without administrator rights
- **WHEN** the user runs `install.ps1` and the per-user policy key is locked
- **THEN** the script asks for elevation and, once granted, writes the policy; after Chrome restarts the extension is installed

#### Scenario: Run twice
- **WHEN** the policy entry already exists and the user runs `install.ps1` again
- **THEN** the script reports that it is already installed and the registry is unchanged

#### Scenario: Elevation refused
- **WHEN** the user declines the elevation prompt
- **THEN** the script says that administrator rights are needed and prints the policy entry to give to IT

### Requirement: Remove with a script
`uninstall.ps1`, and `install.ps1 -Uninstall`, SHALL remove the policy entry it added, and after Chrome restarts the extension SHALL be gone.

#### Scenario: Uninstall
- **WHEN** the user runs `uninstall.ps1` (kept next to `install.ps1`) and restarts Chrome
- **THEN** Work Radar is no longer installed

### Requirement: Update without user action
Every merge to the default branch SHALL publish a new signed package and an update feed, and Chrome SHALL install the new version by itself. A merge whose version was already released SHALL fail instead of publishing.

#### Scenario: New version merged
- **WHEN** a change with a higher version number is merged to `main`
- **THEN** a release with the package is created and the update feed announces that version

#### Scenario: Version not bumped
- **WHEN** a change is merged to `main` with a version that already has a release
- **THEN** the release workflow fails and the feed is unchanged

### Requirement: Keep one extension identity
The package SHALL always be signed with the same key, and the build SHALL fail when the key does not give the extension id that `install.ps1` pins.

#### Scenario: Wrong key
- **WHEN** the build runs with a key that gives another extension id
- **THEN** it stops with a message naming both ids and publishes nothing
