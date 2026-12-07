<script lang="ts">
  import { formatAge } from '../shared/format-age.ts';
  import type { createWorkflowListState } from '../shared/workflow-list-state.svelte.ts';
  import { workflowKey } from '../shared/workflow-ref.ts';
  import type { WorkflowState } from '../shared/workflow-state.ts';
  import type { WorkflowStatus } from '../shared/types.ts';

  const STATE_LABELS: Record<WorkflowState, string> = {
    success: 'Passed',
    failure: 'Failed',
    running: 'Running',
    queued: 'Queued',
    cancelled: 'Cancelled',
    skipped: 'Skipped',
    none: 'No runs',
  };
  const STATE_TONES: Record<WorkflowState, string> = {
    success: 'good',
    failure: 'bad',
    running: 'warn',
    queued: 'warn',
    cancelled: '',
    skipped: '',
    none: '',
  };

  // The time is when the run started while it is unfinished, and when it ended after that.
  const EVENT_VERBS: Record<WorkflowState, string> = {
    success: 'ended',
    failure: 'ended',
    running: 'started',
    queued: 'started',
    cancelled: 'ended',
    skipped: 'ended',
    none: '',
  };

  let {
    workflowList,
    statuses,
  }: { workflowList: ReturnType<typeof createWorkflowListState>; statuses: WorkflowStatus[] } = $props();

  let address = $state('');
  let problem = $state<string | null>(null);
  let isAdding = $state(false);

  const toggleAdding = () => {
    isAdding = !isAdding;
    problem = null;
  };

  // Rows follow the saved list, so an added or removed workflow shows before the next refresh brings its status.
  const rows = $derived(
    workflowList.refs.map((ref) => ({
      ref,
      status: statuses.find((status) => workflowKey(status.ref) === workflowKey(ref)),
    })),
  );

  const submit = async (event: SubmitEvent) => {
    event.preventDefault();
    problem = await workflowList.add(address);
    if (problem !== null) return;
    address = '';
    isAdding = false;
  };
</script>

<section>
  <h2>
    <span>GitHub Actions <span class="muted">({workflowList.refs.length})</span></span>
    <button
      class="add"
      aria-expanded={isAdding}
      aria-label={isAdding ? 'Cancel adding a workflow' : 'Add a workflow'}
      onclick={toggleAdding}
    >
      {isAdding ? '×' : '+'}
    </button>
  </h2>

  {#each rows as { ref, status } (workflowKey(ref))}
    <article>
      {#if !status}
        <span class="chip">Loading...</span>
        <span class="muted">{ref.repo}</span>
        <span>{ref.file}</span>
      {:else if 'failure' in status}
        <span class="chip bad">Unavailable</span>
        <span class="muted">{ref.repo}</span>
        <span>{ref.file}</span>
        <span class="error" role="alert">{status.failure}</span>
      {:else}
        <span class="chip {STATE_TONES[status.state]}">{STATE_LABELS[status.state]}</span>
        <span class="muted">{ref.repo}</span>
        <a href={status.url} target="_blank" rel="noopener noreferrer">{status.name}</a>
        {#if status.eventAt}
          <span class="muted">{EVENT_VERBS[status.state]} {formatAge(status.eventAt)} ago</span>
        {/if}
      {/if}
      <span class="actions">
        {#if status && 'runUrl' in status && status.runUrl}
          <a class="run-link" href={status.runUrl} target="_blank" rel="noopener noreferrer" title="Open the latest run">
            Latest run ↗
          </a>
        {/if}
        <button class="remove" aria-label="Stop watching {ref.file} in {ref.repo}" onclick={() => workflowList.remove(ref)}>
          ×
        </button>
      </span>
    </article>
  {:else}
    <p class="muted">No workflows watched yet.</p>
  {/each}

  {#if isAdding}
  <form onsubmit={submit}>
    <!-- svelte-ignore a11y_autofocus -->
    <input
      autofocus
      type="url"
      bind:value={address}
      placeholder="https://github.com/owner/repo/actions/workflows/ci.yml"
      aria-label="Workflow address"
      required
    />
    <button class="primary" type="submit">Add</button>
  </form>
  {#if problem}<p class="error" role="alert">{problem}</p>{/if}
  {/if}
</section>

<style>
  /* Same size as the section headings in the dashboard, whose styles do not reach into this component. */
  h2 {
    margin: 28px 0 8px;
    font-size: 16px;
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .add {
    padding: 0 8px;
    font-size: 16px;
    line-height: 1.4;
  }
  article {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 10px;
    padding: 8px 12px;
    margin-bottom: 8px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface);
  }
  a {
    font-weight: 600;
    text-decoration: none;
  }
  /* Pinned to the right whatever the row holds, so the buttons never move while the status loads. */
  .actions {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-left: auto;
  }
  /* Shown on hover or keyboard focus only, so rows stay quiet; it keeps its space so nothing shifts. */
  .run-link {
    font-size: 12px;
    font-weight: 400;
    opacity: 0;
  }
  article:hover .run-link,
  .run-link:focus-visible {
    opacity: 1;
  }
  .remove {
    padding: 0 8px;
    line-height: 1.4;
  }
  form {
    display: flex;
    gap: 8px;
  }
  input {
    flex: 1;
    min-width: 0;
    padding: 6px 10px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--background);
    color: var(--text);
    font: inherit;
  }
</style>
