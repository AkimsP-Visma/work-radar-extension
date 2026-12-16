# github-workflows Specification

## Purpose
Defines how the user chooses GitHub Actions workflows to watch and what Work Radar records about each one, so the dashboard can show whether they pass.

## Requirements

### Requirement: Watch a workflow by its address
The extension SHALL let the user add a workflow by pasting its `https://github.com/<owner>/<repo>/actions/workflows/<file>.yml` or `.yaml` address, and SHALL keep the list across refreshes, reloads and browser restarts. A query string, a fragment, a trailing slash and surrounding spaces in the address SHALL be ignored. A workflow SHALL be on the list once, whatever the letter case of its owner and repository.

#### Scenario: Valid address
ID: S-TZQ8CC
- **WHEN** the user adds `https://github.com/Acme/Widgets/actions/workflows/cicd.yml`
- **THEN** the workflow `cicd.yml` of the repository `Acme/Widgets` is on the list

#### Scenario: Not a workflow address
ID: S-9NW2ZK
- **WHEN** the user adds a run address, a repository address, a non-GitHub address or a file that is not `.yml` or `.yaml`
- **THEN** nothing is added and the user is told what an address looks like

#### Scenario: Added twice
ID: S-NHJVRD
- **WHEN** the user adds a workflow that is already on the list
- **THEN** the list is unchanged and the user is told it is already there

#### Scenario: Stop watching
ID: S-GEHKVX
- **WHEN** the user removes a workflow
- **THEN** it leaves the list and no longer appears after the next refresh

### Requirement: Record the latest run of each watched workflow
For every watched workflow the extension SHALL record its name, the address of the workflow, the address of its latest run on the repository's default branch, the time the run started when it is queued or running and the time it ended otherwise, and a state of passed, failed, running, queued, cancelled or skipped. Runs started by pull requests SHALL NOT count. A workflow with no such run SHALL be recorded with the state "no runs" and no run address.

#### Scenario: Finished run
ID: S-J0JXFR
- **WHEN** the latest run on the default branch concluded with failure, timed out or failed to start
- **THEN** the state is failed

#### Scenario: Run in progress
ID: S-D3BGNA
- **WHEN** the latest run is still running
- **THEN** the state is running

#### Scenario: Run waiting for approval
ID: S-MKC6HR
- **WHEN** the latest run waits for someone to approve it
- **THEN** the state is queued, not passed

#### Scenario: Never run
ID: S-HKWVF4
- **WHEN** the workflow has no run on the default branch
- **THEN** the state is "no runs"

### Requirement: Isolate a workflow that cannot be read
A workflow that GitHub refuses or cannot find SHALL be recorded as unavailable with a message that names the likely causes, the address and the token's Actions read access, and SHALL NOT stop the other workflows or the pull requests from being recorded, nor mark GitHub as failed.

#### Scenario: One workflow is not accessible
ID: S-P3DB0Z
- **WHEN** one of two watched workflows answers 404
- **THEN** it is recorded as unavailable with a message, the other is recorded normally, and the pull request sections are unaffected
