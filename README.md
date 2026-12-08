# Work Radar

A Chrome extension that gathers what waits on you into one badge and one dashboard: GitHub pull requests,
GitHub Actions workflows you watch, and Jira issues.

## Dashboard

![The Work Radar dashboard](docs/screenshots/dashboard.png)

- **Awaiting my review** and **My open pull requests**, with review decision, check state and labels.
- **GitHub Actions**: watch workflows by pasting their address behind the + button. Each row shows the state of the
  latest run on the default branch. The token needs read access to Actions on those repositories.
- **Jira** issues assigned to you and a filter of your own, grouped by status. Statuses can be collapsed, and an
  issue can be moved to another status from its card.

## Popup

![The Work Radar popup](docs/screenshots/popup.png)

A count per section, with a shortcut to the dashboard.

## Install

Chrome installs Work Radar and keeps it up to date by itself. Once per machine, download `install.ps1` from this
repository and run:

```
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

Accept the administrator prompt if it appears, then quit Chrome completely and open it again; the extension shows up
within about 30 seconds. To remove it, run `uninstall.ps1` from the same folder (or `install.ps1 -Uninstall`).
New versions arrive without any action. Saved tokens do not carry over from an unpacked copy, so enter them once in the settings page.

## Build

```
npm install
npm run build
```

Then load the `dist` folder as an unpacked extension on `chrome://extensions`.

## Screenshots

The screenshots above are rendered from the real dashboard and popup, fed with made-up data from
`docs/preview/sample-data.ts`, so nothing private is shown. Rerender them after a change to either page:

```
npm run screenshots
```

It needs Chrome or Edge; set `CHROME_PATH` if neither is in a usual place.
