<script lang="ts">
  import { versionLabel } from './version-label.ts';

  const label = versionLabel(chrome.runtime.getManifest());
</script>

<p class="version muted">{label}</p>

<style>
  .version {
    margin: 16px 0 0;
    font-size: 12px;
  }
</style>
