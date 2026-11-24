<script lang="ts">
  import type { createCollapsedState } from '../shared/collapsed-state.svelte.ts';
  import { groupByStatus, statusColor } from '../shared/jira-statuses.ts';
  import type { WorkItem } from '../shared/types.ts';
  import ItemCard from './ItemCard.svelte';

  // One shared state, so a status collapsed in one Jira section is collapsed in the other too.
  let { items, collapsedState }: { items: WorkItem[]; collapsedState: ReturnType<typeof createCollapsedState> } =
    $props();

  const groups = $derived(groupByStatus(items));
</script>

{#each groups as group (group.status)}
  {@const isOpen = !collapsedState.isCollapsed(group.status)}
  <div class="group">
    <h3>
      <button class="toggle" aria-expanded={isOpen} onclick={() => collapsedState.toggle(group.status)}>
        <span class="arrow" aria-hidden="true">{isOpen ? '▾' : '▸'}</span>
        <span class="chip tinted" style:--tint={statusColor(group.status)}>{group.status}</span>
        <span class="muted">{group.items.length}</span>
      </button>
    </h3>
    {#if isOpen}
      {#each group.items as item (item.id)}
        <ItemCard {item} />
      {/each}
    {/if}
  </div>
{:else}
  <p class="muted">Nothing here.</p>
{/each}

<style>
  .group {
    margin-top: 12px;
  }
  h3 {
    margin: 0 0 6px;
    font-size: 13px;
  }
  .toggle {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  .arrow {
    width: 1em;
  }
</style>
