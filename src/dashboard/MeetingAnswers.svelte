<script lang="ts">
  import type { MeetingAnswer } from '../shared/calendar-requests.ts';
  import { requestCalendarAnswer } from '../shared/messages.ts';
  import type { Meeting } from '../shared/types.ts';

  const ANSWERS: { answer: MeetingAnswer; label: string }[] = [
    { answer: 'accepted', label: 'Yes' },
    { answer: 'tentative', label: 'Maybe' },
    { answer: 'declined', label: 'No' },
  ];

  let { meeting }: { meeting: Meeting } = $props();
  let pendingAnswer = $state<MeetingAnswer | null>(null);
  let failureMessage = $state<string | null>(null);

  // The new response shows only after the worker's refresh, so the card never claims what Google did not confirm.
  const answer = async (chosen: MeetingAnswer) => {
    pendingAnswer = chosen;
    failureMessage = null;
    try {
      await requestCalendarAnswer(meeting.id, chosen);
    } catch (error) {
      failureMessage = error instanceof Error ? error.message : String(error);
    } finally {
      pendingAnswer = null;
    }
  };
</script>

<div class="answers" role="group" aria-label="Answer the invitation">
  {#each ANSWERS as { answer: option, label } (option)}
    <button
      type="button"
      class:chosen={meeting.response === option}
      aria-pressed={meeting.response === option}
      disabled={pendingAnswer !== null}
      onclick={() => answer(option)}
    >
      {pendingAnswer === option ? '...' : label}
    </button>
  {/each}
</div>
{#if failureMessage}
  <p class="error answer-failure" role="alert">{failureMessage}</p>
{/if}

<style>
  .answers {
    position: relative;
    z-index: 1;
    display: flex;
    gap: 4px;
  }
  button {
    padding: 2px 10px;
    font-size: 12px;
  }
  button.chosen {
    background: var(--accent);
    border-color: var(--accent);
    color: #ffffff;
  }
  .answer-failure {
    position: relative;
    z-index: 1;
    margin: 4px 0 0;
    font-size: 12px;
  }
</style>
