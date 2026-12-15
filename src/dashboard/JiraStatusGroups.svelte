<script lang="ts">
  import type { createCollapsedState } from '../shared/collapsed-state.svelte.ts';
  import { groupByStatus, statusColor } from '../shared/jira-statuses.ts';
  import { issueReadyReason } from '../shared/ready-to-move.ts';
  import type { PullRequestCounts } from '../shared/pull-request-counts.ts';
  import type { WorkItem } from '../shared/types.ts';
  import ItemCard from './ItemCard.svelte';

  // One shared state, so a status collapsed in one Jira section is collapsed in the other too.
  let {
    items,
    collapsedState,
    pullRequestCounts,
    isReadinessShown,
  }: {
    items: WorkItem[];
    collapsedState: ReturnType<typeof createCollapsedState>;
    pullRequestCounts: Record<string, PullRequestCounts> | undefined;
    isReadinessShown: boolean;
  } = $props();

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
        {@const counts = item.source === 'jira' ? pullRequestCounts?.[item.key] : undefined}
        <ItemCard
          {item}
          pullRequestCounts={counts}
          readyReason={isReadinessShown && item.source === 'jira' ? issueReadyReason(item, counts) : null}
        />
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
    padding: 3px 12px 3px 8px;
    border: 1px solid var(--border);
    border-radius: 999px;
    background: color-mix(in srgb, var(--background) 88%, transparent);
    backdrop-filter: blur(6px);
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  /* The tint sits on the page color, not on the radar behind, so the label stays readable. */
  .toggle .chip {
    background: color-mix(in srgb, var(--tint) 22%, var(--background));
  }
  .arrow {
    width: 1em;
  }
</style>
