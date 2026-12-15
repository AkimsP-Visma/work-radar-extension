<script lang="ts">
  import RadarBackdrop from '../shared/RadarBackdrop.svelte';
  import { requestRefresh } from '../shared/messages.ts';
  import { SECTION_DEFINITIONS } from '../shared/sections.ts';
  import SetupNotice from '../shared/SetupNotice.svelte';
  import VersionLabel from '../shared/VersionLabel.svelte';
  import { createSnapshotState } from '../shared/snapshot-state.svelte.ts';

  // Jira section titles already start with "Jira:"; the dashboard needs no prefix because its columns name the source.
  const GITHUB_TITLE_PREFIX = 'GH: ';
  const DASHBOARD_PATH = 'src/dashboard/dashboard.html';

  const snapshotState = createSnapshotState();
  let isRefreshing = $state(false);

  const refresh = async () => {
    isRefreshing = true;
    await requestRefresh();
    isRefreshing = false;
  };

  const openDashboard = () => chrome.tabs.create({ url: chrome.runtime.getURL(DASHBOARD_PATH) });
  const openSettings = () => chrome.runtime.openOptionsPage();
</script>

<RadarBackdrop isAlert={snapshotState.hasWaitingItems} />

<main>
  <h1>Work Radar</h1>

  <SetupNotice />

  {#if snapshotState.current}
    <ul class="counts">
      {#each SECTION_DEFINITIONS as { key, source, title, isHiddenWhenEmpty } (key)}
        {@const count = snapshotState.current.sections[key]?.length ?? 0}
        {#if count > 0 || !isHiddenWhenEmpty}
          <li><span>{source === 'github' ? GITHUB_TITLE_PREFIX : ''}{title}</span> <strong>{count}</strong></li>
        {/if}
      {/each}
    </ul>
    {#each Object.entries(snapshotState.current.errors) as [source, message] (source)}
      <p class="error">{source}: {message}</p>
    {/each}
  {:else}
    <p class="muted">Nothing loaded yet.</p>
  {/if}

  <div class="actions">
    <button class="primary" onclick={openDashboard}>Open dashboard</button>
    <button onclick={refresh} disabled={isRefreshing}>{isRefreshing ? 'Refreshing...' : 'Refresh'}</button>
    <button onclick={openSettings}>Settings</button>
  </div>

  <VersionLabel />
</main>

<style>
  main {
    width: 320px;
    padding: 12px 16px 16px;
  }
  h1 {
    margin: 0 0 8px;
    font-size: 16px;
  }
  .counts {
    margin: 0 0 12px;
    padding: 0;
    list-style: none;
  }
  .counts li {
    display: flex;
    justify-content: space-between;
    padding: 4px 0;
    border-bottom: 1px solid var(--border);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
</style>
