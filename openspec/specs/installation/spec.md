# installation Specification

## Purpose
Defines how Work Radar is installed on a teammate's machine and how it receives new versions, so that nobody has to build the extension or load it by hand.

## Requirements

### Requirement: Install with a double-click
The repository SHALL provide `INSTALL.bat`, which a user starts with a double-click and which makes Chrome install Work Radar by itself and take every later version from the project's update feed. It SHALL try the per-user policy first and, when that is not writable, SHALL ask for administrator rights and write the machine-wide policy instead. Running it again SHALL NOT add a second entry.

#### Scenario: First run without administrator rights
ID: S-Z4NW1J
- **WHEN** the user double-clicks `INSTALL.bat` and the per-user policy key is locked
- **THEN** the script asks for elevation and, once granted, writes the policy; after Chrome restarts the extension is installed

#### Scenario: Run twice
ID: S-WPNRS2
- **WHEN** the policy entry already exists and the user double-clicks `INSTALL.bat` again
- **THEN** the script reports that it is already installed and the registry is unchanged

#### Scenario: Run on an install that does not update
ID: S-JX2ZFH
- **WHEN** Work Radar was installed by an earlier `INSTALL.bat` that set only the install entry, and the user double-clicks the current `INSTALL.bat` and restarts Chrome
- **THEN** Chrome updates the installed copy to the feed's version without uninstalling it, and the saved settings are kept

#### Scenario: Other extension settings
ID: S-GS8YWJ
- **WHEN** Chrome's policy already holds settings for other extensions and the user runs `INSTALL.bat` or `UNINSTALL.bat`
- **THEN** those settings are unchanged

#### Scenario: Elevation refused
ID: S-FKKZZ9
- **WHEN** the user declines the elevation prompt
- **THEN** the script says that administrator rights are needed and prints the policy entry to give to IT

### Requirement: Remove with a script
`UNINSTALL.bat` SHALL remove the policy entries that `INSTALL.bat` added, and after Chrome restarts the extension SHALL be gone.

#### Scenario: Uninstall
ID: S-T9E797
- **WHEN** the user double-clicks `UNINSTALL.bat` and restarts Chrome
- **THEN** Work Radar is no longer installed

### Requirement: Update without user action
Every merge to the default branch that changes the built extension SHALL publish a new signed package and an update feed, and Chrome SHALL install the new version by itself. Each published package SHALL have a version higher than every earlier one, whether or not the version in `package.json` was changed. A merge that changes only files outside the extension (documentation, specs, tests, workflow files, installer scripts) SHALL NOT start a release.

#### Scenario: Extension change merged
ID: S-5T9610
- **WHEN** a change to the extension's source is merged to `main`
- **THEN** a release with the package is created and the update feed announces a version higher than the previous one

#### Scenario: Installed copy picks up a release
ID: S-8ZE9XS
- **WHEN** a release is published and Chrome next checks for extension updates
- **THEN** the installed copy moves to the released version without the user doing anything

#### Scenario: Version in package.json not changed
ID: S-SVDPQT
- **WHEN** two such changes are merged with the same version in `package.json`
- **THEN** both are released and the second one's version is higher than the first one's

#### Scenario: Documentation-only merge
ID: S-CNDTC5
- **WHEN** a change that touches only documentation is merged to `main`
- **THEN** no release workflow run starts and the feed is unchanged

### Requirement: Keep one extension identity
The package SHALL always be signed with the same key, and the build SHALL fail when the key does not give the extension id that `scripts/chrome-policy.ps1` pins.

#### Scenario: Wrong key
ID: S-99JVQY
- **WHEN** the build runs with a key that gives another extension id
- **THEN** it stops with a message naming both ids and publishes nothing
