<script lang="ts">
  import { releaseNotesUrl, versionLabel } from './version-label.ts';

  const { version } = chrome.runtime.getManifest();
</script>

<p class="version">
  <a href={releaseNotesUrl(version)} target="_blank" rel="noopener noreferrer" title="Release notes">{versionLabel(version)}</a>
</p>

<style>
  .version {
    margin: 16px 0 0;
    font-size: 12px;
  }
  a {
    color: var(--muted);
    text-decoration: none;
  }
  a:hover,
  a:focus-visible {
    text-decoration: underline;
  }
</style>
