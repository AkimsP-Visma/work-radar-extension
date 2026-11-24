<script lang="ts">
  import { groupByStatus, statusColor } from '../shared/jira-statuses.ts';
  import type { WorkItem } from '../shared/types.ts';
  import ItemCard from './ItemCard.svelte';

  let { items }: { items: WorkItem[] } = $props();

  const groups = $derived(groupByStatus(items));
</script>

{#each groups as group (group.status)}
  <div class="group">
    <h3>
      <span class="chip tinted" style:--tint={statusColor(group.status)}>{group.status}</span>
      <span class="muted">{group.items.length}</span>
    </h3>
    {#each group.items as item (item.id)}
      <ItemCard {item} />
    {/each}
  </div>
{:else}
  <p class="muted">Nothing here.</p>
{/each}

<style>
  .group {
    margin-top: 12px;
  }
  h3 {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0 0 6px;
    font-size: 13px;
  }
</style>
