<script lang="ts">
  import { createSetupState } from './setup-state.svelte.ts';

  const setupState = createSetupState();
  const openSettings = () => chrome.runtime.openOptionsPage();
</script>

{#if setupState.missing.length > 0}
  <div class="notice" role="status">
    {#each setupState.missing as setup (setup.source)}
      <p>
        {setup.message}
        <a href={setup.tokenUrl} target="_blank" rel="noopener noreferrer">Create a token</a>
      </p>
    {/each}
    <button onclick={openSettings}>Open settings</button>
  </div>
{/if}

<style>
  .notice {
    margin: 12px 0;
    padding: 8px 12px;
    border: 1px solid var(--warn);
    border-radius: 8px;
    background: var(--surface);
  }
  p {
    margin: 4px 0;
  }
  button {
    margin-top: 4px;
  }
</style>
