# github-workflows design

## How it works
The watched list lives in local extension storage, separate from the snapshot, because it is the user's choice and not fetched data. Each refresh reads the list in the background worker and asks GitHub for every workflow's name, its repository's default branch, and the latest run on that branch. The results are stored in the snapshot beside the pull requests.

## Decisions
- **The state shown is the latest run on the default branch.** Runs on feature branches would make the state flip with whatever the user pushed last, so it would say little about the health of the repository.
- **Actions data comes from the REST API.** GraphQL reaches a workflow only through a node id that cannot be derived from its file name.
- **Workflows are read one after another.** Like the pull request counts, this keeps clear of GitHub's secondary rate limit.
- **A run's time is its start while unfinished and its last update once finished.** GitHub gives a run no end time, and a finished run is not updated again unless it is re-run.
- **The end time is the run's last update, not its start plus its duration.** A run has no duration field; it comes from a separate timing call, which is a billing endpoint that already returns empty billing data. Across eight finished runs, including re-runs, start plus that duration equalled the last update to the second, so the extra call per workflow buys nothing.
- **The name comes from the workflow, not the run.** A run can be renamed by `run-name`, which would change the label from run to run.

## Constraints and limitations
- GitHub does not expose which workflows a user pinned in its own page, so the list is kept by the extension.
- The GitHub token needs read access to Actions on each repository, or the workflow is shown as unavailable.
