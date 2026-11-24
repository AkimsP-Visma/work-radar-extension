<script lang="ts">
  import { formatAge } from '../shared/format-age.ts';
  import JiraStatusMover from './JiraStatusMover.svelte';
  import { summarizePullRequests, type PullRequestCounts, type PullRequestState } from '../shared/pull-request-counts.ts';
  import type { CheckState, ReviewDecision, WorkItem } from '../shared/types.ts';

  const REVIEW_LABELS: Record<ReviewDecision, string> = {
    APPROVED: 'Approved',
    CHANGES_REQUESTED: 'Changes requested',
    REVIEW_REQUIRED: 'Review required',
  };
  const REVIEW_TONES: Record<ReviewDecision, string> = {
    APPROVED: 'good',
    CHANGES_REQUESTED: 'bad',
    REVIEW_REQUIRED: 'warn',
  };
  const CHECK_LABELS: Record<CheckState, string> = {
    SUCCESS: 'Checks passed',
    FAILURE: 'Checks failed',
    ERROR: 'Checks errored',
    PENDING: 'Checks running',
    EXPECTED: 'Checks expected',
  };
  const CHECK_TONES: Record<CheckState, string> = {
    SUCCESS: 'good',
    FAILURE: 'bad',
    ERROR: 'bad',
    PENDING: 'warn',
    EXPECTED: 'warn',
  };

  // Merged uses GitHub's purple; open is the success tone; a draft keeps the neutral chip.
  const PULL_REQUEST_CHIP_CLASSES: Record<PullRequestState, string> = { open: 'good', draft: '', merged: 'tinted' };
  const MERGED_COLOR = '#8250df';

  let { item, pullRequestCounts }: { item: WorkItem; pullRequestCounts?: PullRequestCounts } = $props();
</script>

<article>
  <a href={item.url} target="_blank" rel="noopener noreferrer">{item.title}</a>

  <div class="meta muted">
    {#if item.source === 'github'}
      <span>{item.repository}#{item.number}</span>
      <span>by {item.author}</span>
      <span>opened {formatAge(item.createdAt)} ago</span>
    {:else}
      <span>{item.key}</span>
      <span>{item.issueType}</span>
      <span>updated {formatAge(item.updatedAt)} ago</span>
    {/if}
  </div>

  <div class="chips">
    {#if item.source === 'github'}
      {#if item.isDraft}<span class="chip">Draft</span>{/if}
      {#if item.reviewDecision}
        <span class="chip {REVIEW_TONES[item.reviewDecision]}">{REVIEW_LABELS[item.reviewDecision]}</span>
      {/if}
      {#if item.checkState}
        <span class="chip {CHECK_TONES[item.checkState]}">{CHECK_LABELS[item.checkState]}</span>
      {/if}
    {:else}
      <JiraStatusMover {item} />
      {#if item.priority}<span class="chip">{item.priority}</span>{/if}
      {#each summarizePullRequests(pullRequestCounts) as { state, text } (state)}
        <span
          class="chip {PULL_REQUEST_CHIP_CLASSES[state]}"
          style:--tint={state === 'merged' ? MERGED_COLOR : undefined}
          title="Pull requests that mention {item.key}"
        >
          {text}
        </span>
      {/each}
    {/if}
    {#each item.labels as label (label.name)}
      <span class="chip tinted" style:--tint={label.color}>{label.name}</span>
    {/each}
  </div>
</article>

<style>
  article {
    padding: 10px 12px;
    margin-bottom: 8px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface);
  }
  a {
    font-weight: 600;
    text-decoration: none;
  }
  .meta {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    margin: 2px 0 6px;
    font-size: 12px;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
</style>
