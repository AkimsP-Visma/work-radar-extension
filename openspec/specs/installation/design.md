# installation design

## How it works
The batch files `INSTALL.bat` and `UNINSTALL.bat` start `scripts/chrome-policy.ps1`, which writes an `ExtensionInstallForcelist` entry (`<extension id>;<update feed url>`) into Chrome's policy registry key. Chrome reads the feed, downloads the signed CRX it names and rechecks the feed on its own schedule. A GitHub Actions workflow builds `dist/`, packs it with `scripts/build-crx.mjs`, attaches the CRX to a GitHub release and publishes the CRX and `updates.xml` to the `gh-pages` branch, which GitHub Pages serves.

## Decisions
- **The repository is public.** Chrome fetches the feed and the CRX without signing in, so they must be reachable anonymously; GitHub Pages of a private repository is not.
- **One PowerShell script installs and removes; the batch files only call it.** The two paths share the elevation and registry handling, so a switch avoids keeping two copies in step. The batch files exist so a double-click works without the execution policy getting in the way.
- **Version numbers gate publishing, so the build supplies the last part.** Chrome installs a feed version only when it is higher than the installed one, so a release for an existing version would be silently ignored. The release step appends the workflow run number as a fourth part (`1.2.3.<run>`), which only goes up and compares correctly across changes of `package.json`'s version. A forgotten bump therefore never blocks or silently skips a release, and `package.json` holds the version people choose to move for a feature or fix. Tags and the feed use the stamped version.
- **The workflow's `paths` list is the set of files the build reads** (`src`, `public`, build config, `package.json` and its lock file, the packing scripts). Everything else cannot change what Chrome receives. A list of what to include fails silently when a new build input is forgotten, which is accepted because the inputs rarely change.
- **Local builds are told apart by `version_name`.** The build writes the package version and the build time into `version_name`, which Chrome shows on the extension card, so a reloaded unpacked build can be recognised without changing the version.
- **The extension id is pinned in three places** (the policy script, the build script and the feed), because the id comes from the signing key and cannot be changed without every installation having to be replaced.

## Constraints and limitations
- The signing key lives in the `CRX_PRIVATE_KEY` repository secret. Losing it forces a new extension id, which re-installs every user and discards their saved tokens, since those are encrypted per extension profile.
- A force-installed copy has a different id from an unpacked copy loaded from `dist`, so both can run side by side and each keeps its own settings.
- Force-install from a self-hosted feed works only where Chrome accepts policy from the registry, which is the case on managed Windows machines.
