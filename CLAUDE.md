<!-- visma-openspec:begin -->
## OpenSpec conventions (mandatory)

This repo uses the Visma OpenSpec conventions. Before planning or making any code change in this
repo, load the `visma-openspec:openspec-conventions` skill and follow it; it decides whether the
change needs a spec. This is required, not optional.

If that skill isn't available (it's missing from your skill list, or loading it fails with
`Unknown skill`), the `visma-openspec` plugin from the visma-plugins marketplace isn't installed.
Don't plan or make the change. Tell the user to run `/plugin install visma-openspec@visma-plugins`
and start a new session, then wait, unless they tell you to proceed without it. A working
`openspec` CLI doesn't prove the plugin is installed: a schema left by an earlier install keeps it
working after the plugin is removed.
<!-- visma-openspec:end -->

## Working rules

- **Check the build on Chrome's extension card.** `npm run build` stamps `dist/manifest.json` with the
  `package.json` version and the build time in `version_name` (like `0.5.3-20261208T1552`), so reload
  the extension and compare that time to know which build is loaded. The release workflow adds the
  run number as a fourth version part, so a forgotten bump never fails a release.
- **Bump the version only for a user-visible feature or fix.** Run
  `npm version <next> --no-git-tag-version` (updates `package.json` and `package-lock.json`).
  `public/manifest.json` has no version of its own; the build copies it from `package.json`.
- **The release workflow's `paths` list is the set of files that reach Chrome.** When the build starts
  reading a new file or folder, add it there, or merges that change only it will not release.
- **Rerender the README screenshots when the dashboard or popup look changes.** Run `npm run screenshots` and
  commit the new `docs/screenshots/*.png`. Do it only when something those two pages show changes (layout, text,
  chips, a new section or button); the settings page, the background worker and non-visual changes need nothing, as
  the README has no picture of them. When a new feature should appear in the pictures, add it to
  `docs/preview/sample-data.ts` first. Look at the new pictures before committing them. The pictures are rendered from
  the real dashboard and popup, fed with made-up data from that file, so nothing private is shown. The command needs
  Chrome or Edge; set `CHROME_PATH` if neither is in a usual place.
- **Don't create worktrees.** Work directly in the main checkout. The extension is loaded unpacked
  from the main checkout's `dist` folder, so a change made in a worktree never reaches Chrome.
