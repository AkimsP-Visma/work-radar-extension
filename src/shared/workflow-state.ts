export type WorkflowState = 'success' | 'failure' | 'running' | 'queued' | 'cancelled' | 'skipped' | 'none';

const FAILED_CONCLUSIONS = new Set(['failure', 'timed_out', 'startup_failure']);
const SKIPPED_CONCLUSIONS = new Set(['skipped', 'neutral', 'stale']);

// Reduces GitHub's run status and conclusion to the one state shown on the chip.
export const workflowStateOf = (status: string, conclusion: string | null): WorkflowState => {
  if (status === 'in_progress') return 'running';
  if (status !== 'completed') return 'queued';
  if (conclusion === 'success') return 'success';
  if (conclusion === 'cancelled') return 'cancelled';
  if (conclusion !== null && FAILED_CONCLUSIONS.has(conclusion)) return 'failure';
  if (conclusion !== null && SKIPPED_CONCLUSIONS.has(conclusion)) return 'skipped';
  // action_required: the run waits for someone to approve it.
  return 'queued';
};
