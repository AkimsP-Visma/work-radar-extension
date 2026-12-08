# installation design

## How it works
The batch files `INSTALL.bat` and `UNINSTALL.bat` start `scripts/chrome-policy.ps1`, which writes an `ExtensionInstallForcelist` entry (`<extension id>;<update feed url>`) into Chrome's policy registry key. Chrome reads the feed, downloads the signed CRX it names and rechecks the feed on its own schedule. A GitHub Actions workflow builds `dist/`, packs it with `scripts/build-crx.mjs`, attaches the CRX to a GitHub release and publishes the CRX and `updates.xml` to the `gh-pages` branch, which GitHub Pages serves.

## Decisions
- **The repository is public.** Chrome fetches the feed and the CRX without signing in, so they must be reachable anonymously; GitHub Pages of a private repository is not.
- **One PowerShell script installs and removes; the batch files only call it.** The two paths share the elevation and registry handling, so a switch avoids keeping two copies in step. The batch files exist so a double-click works without the execution policy getting in the way.
- **Version numbers gate publishing.** Chrome installs a feed version only when it is higher than the installed one, so a release for an existing version would be silently ignored.
- **The extension id is pinned in three places** (the policy script, the build script and the feed), because the id comes from the signing key and cannot be changed without every installation having to be replaced.

## Constraints and limitations
- The signing key lives in the `CRX_PRIVATE_KEY` repository secret. Losing it forces a new extension id, which re-installs every user and discards their saved tokens, since those are encrypted per extension profile.
- A force-installed copy has a different id from an unpacked copy loaded from `dist`, so both can run side by side and each keeps its own settings.
- Force-install from a self-hosted feed works only where Chrome accepts policy from the registry, which is the case on managed Windows machines.
