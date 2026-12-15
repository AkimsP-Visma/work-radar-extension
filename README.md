# Work Radar

A Chrome extension that gathers what waits on you into one badge and one dashboard: GitHub pull requests,
GitHub Actions workflows you watch, and Jira issues.

## Dashboard

![The Work Radar dashboard](docs/screenshots/dashboard.png)

- **Awaiting my review**, **My open pull requests** and **Assigned to me** (shown only when something is assigned), with review decision, check state and labels.
- **GitHub Actions**: watch workflows by pasting their address behind the + button. Each row shows the state of the
  latest run on the default branch. The token needs read access to Actions on those repositories.
- **Jira** issues assigned to you and a filter of your own, grouped by status. Statuses can be collapsed, and an
  issue can be moved to another status from its card.

## Popup

![The Work Radar popup](docs/screenshots/popup.png)

A count per section, with a shortcut to the dashboard.

## Install

1. Download this repository as a ZIP (Code, then Download ZIP), then unpack it  
   OR  
   Clone repository in some folder 
2. Double-click `INSTALL.bat`.
3. Accept the administrator prompt if it appears
4. Quit Chrome completely and open it again
5. The extension should show up within about 30 seconds.
6. Enter Jira and Github tokens in the settings page.

Chrome installs Work Radar and keeps it up to date by itself, new versions arrive without any action. 

If your copy is stuck on version 0.5.0, double-click `INSTALL.bat` once more and restart Chrome. Copies installed before the fix never looked for updates; this fixes them in place and keeps your tokens.

## Uninstall

To remove extension, double-click `UNINSTALL.bat`.

## Build (for development)

```
npm install
npm run build
```

Then load the `dist` folder as an unpacked extension on `chrome://extensions`.
