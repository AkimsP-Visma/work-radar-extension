<script lang="ts">
  import { createClients } from '../shared/clients.ts';
  import { statusColor } from '../shared/jira-statuses.ts';
  import type { JiraTransition } from '../shared/jira-client.ts';
  import { requestRefresh } from '../shared/messages.ts';
  import { loadSettings } from '../shared/storage.ts';
  import type { JiraItem } from '../shared/types.ts';

  let { item }: { item: JiraItem } = $props();

  let isOpen = $state(false);
  let isBusy = $state(false);
  let transitions = $state<JiraTransition[]>([]);
  let failureMessage = $state('');

  const requireJiraClient = async () => {
    const { jiraClient } = createClients(await loadSettings());
    if (!jiraClient) throw new Error('Jira credentials are not set.');
    return jiraClient;
  };

  const run = async (action: () => Promise<void>) => {
    isBusy = true;
    failureMessage = '';
    try {
      await action();
    } catch (error) {
      failureMessage = error instanceof Error ? error.message : String(error);
    } finally {
      isBusy = false;
    }
  };

  const toggle = async () => {
    isOpen = !isOpen;
    if (!isOpen) return;
    await run(async () => {
      transitions = await (await requireJiraClient()).getTransitions(item.key);
    });
  };

  const move = (transition: JiraTransition) =>
    run(async () => {
      await (await requireJiraClient()).transitionIssue(item.key, transition.id);
      isOpen = false;
      await requestRefresh();
    });
</script>

<button
  class="chip tinted status"
  style:--tint={statusColor(item.status)}
  aria-expanded={isOpen}
  title="Change status"
  onclick={toggle}
>
  {item.status} <span aria-hidden="true">▾</span>
</button>

{#if isOpen}
  <div class="moves">
    {#if isBusy}
      <span class="muted">Working...</span>
    {:else}
      {#each transitions as transition (transition.id)}
        <button
          class="chip tinted"
          style:--tint={statusColor(transition.targetStatus)}
          onclick={() => move(transition)}
        >
          {transition.targetStatus}
        </button>
      {:else}
        {#if !failureMessage}<span class="muted">No moves available.</span>{/if}
      {/each}
    {/if}
    {#if failureMessage}<span class="error" role="alert">{failureMessage}</span>{/if}
  </div>
{/if}

<style>
  .status,
  .moves .chip {
    padding: 1px 8px;
    color: inherit;
    font-size: 12px;
    cursor: pointer;
  }
  .moves {
    flex-basis: 100%;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    padding: 6px 0 2px;
  }
</style>
