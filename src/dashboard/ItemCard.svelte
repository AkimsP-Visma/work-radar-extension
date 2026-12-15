<script lang="ts">
  import { formatAge } from '../shared/format-age.ts';
  import JiraStatusMover from './JiraStatusMover.svelte';
  import StatusIcon, { type StatusIconName } from './StatusIcon.svelte';
  import { summarizePullRequests, type PullRequestCounts, type PullRequestState } from '../shared/pull-request-counts.ts';
  import type { CheckState, ReviewStatus, WorkItem } from '../shared/types.ts';

  interface StatusDisplay {
    label: string;
    tone: 'good' | 'bad' | 'warn';
    icon: StatusIconName;
  }

  const REVIEW_DISPLAYS: Record<ReviewStatus, StatusDisplay> = {
    APPROVED: { label: 'Approved', tone: 'good', icon: 'check' },
    CHANGES_REQUESTED: { label: 'Changes requested', tone: 'bad', icon: 'cross' },
    PENDING: { label: 'Review pending', tone: 'warn', icon: 'clock' },
  };
  const CHECK_DISPLAYS: Record<CheckState, StatusDisplay> = {
    SUCCESS: { label: 'Checks passed', tone: 'good', icon: 'check' },
    FAILURE: { label: 'Checks failed', tone: 'bad', icon: 'cross' },
    ERROR: { label: 'Checks errored', tone: 'bad', icon: 'cross' },
    PENDING: { label: 'Checks running', tone: 'warn', icon: 'clock' },
    EXPECTED: { label: 'Checks expected', tone: 'warn', icon: 'clock' },
  };
  const CONFLICTS_DISPLAY: StatusDisplay = { label: 'Merge conflicts', tone: 'bad', icon: 'warning' };
  const FLAGGED_DISPLAY: StatusDisplay = { label: 'Flagged', tone: 'warn', icon: 'flag' };

  // Merged uses GitHub's purple; open is the success tone; a draft keeps the neutral chip.
  const PULL_REQUEST_CHIP_CLASSES: Record<PullRequestState, string> = { open: 'good', draft: '', merged: 'tinted' };
  const MERGED_COLOR = '#8250df';

  let {
    item,
    pullRequestCounts,
    readyReason = null,
  }: { item: WorkItem; pullRequestCounts?: PullRequestCounts; readyReason?: string | null } = $props();

  const statusDisplays = $derived.by((): StatusDisplay[] => {
    if (item.source === 'jira') return item.isFlagged ? [FLAGGED_DISPLAY] : [];
    return [
      item.reviewStatus ? REVIEW_DISPLAYS[item.reviewStatus] : null,
      item.checkState ? CHECK_DISPLAYS[item.checkState] : null,
      item.hasConflicts ? CONFLICTS_DISPLAY : null,
    ].filter((display): display is StatusDisplay => display !== null);
  });
</script>

<article class:flagged={item.source === 'jira' && item.isFlagged} class:ready={readyReason !== null} title={readyReason}>
  <div class="content">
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
  </div>

  {#if statusDisplays.length}
    <div class="statuses">
      {#each statusDisplays as { label, tone, icon } (label)}
        <span class="status {tone}"><StatusIcon name={icon} />{label}</span>
      {/each}
    </div>
  {/if}
</article>

<style>
  article {
    position: relative;
    overflow: hidden;
    display: flex;
    gap: 12px;
    padding: 10px 12px;
    margin-bottom: 8px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface);
  }
  article.flagged {
    border-color: var(--flagged);
    background: var(--flagged-background);
  }
  /* Deliberately ignores prefers-reduced-motion: the glow is the point of the indicator. */
  article.ready::before {
    content: '';
    position: absolute;
    inset: 0 auto 0 0;
    width: 4px;
    background: linear-gradient(180deg, var(--ready) 0%, var(--ready-glow) 25%, var(--ready) 50%, var(--ready-glow) 75%, var(--ready) 100%);
    background-size: 100% 300%;
    box-shadow: 0 0 10px var(--ready);
    animation: ready-sweep 2.4s linear infinite;
  }
  @keyframes ready-sweep {
    from {
      background-position: 0 0;
    }
    to {
      background-position: 0 -150%;
    }
  }
  .content {
    flex: 1;
    min-width: 0;
  }
  .statuses {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 4px;
    flex-shrink: 0;
  }
  .status {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    white-space: nowrap;
  }
  .status.good {
    color: var(--good);
  }
  .status.bad {
    color: var(--bad);
  }
  .status.warn {
    color: var(--warn);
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
