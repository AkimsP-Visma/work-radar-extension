<script lang="ts">
  import type { MeetingAnswer } from '../shared/calendar-requests.ts';
  import { requestCalendarAnswer } from '../shared/messages.ts';
  import type { Meeting } from '../shared/types.ts';
  import MeetingIcon, { type MeetingIconName } from './MeetingIcon.svelte';

  const ANSWERS: { answer: MeetingAnswer; label: string; icon: MeetingIconName }[] = [
    { answer: 'accepted', label: 'Yes', icon: 'check' },
    { answer: 'tentative', label: 'Maybe', icon: 'question' },
    { answer: 'declined', label: 'No', icon: 'close' },
  ];

  // Text buttons on a card, a segmented control in the details dialog, round icons in a card's hover column.
  // The icons have no room for a message, so they hand the failure to the card instead of showing it.
  let {
    meeting,
    variant = 'compact',
    failureMessage = $bindable(null),
  }: { meeting: Meeting; variant?: 'compact' | 'segmented' | 'icons'; failureMessage?: string | null } = $props();
  let pendingAnswer = $state<MeetingAnswer | null>(null);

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

<div class="answers {variant}" role="group" aria-label="Answer the invitation">
  {#each ANSWERS as { answer: option, label, icon } (option)}
    <button
      type="button"
      class="{option}"
      class:chosen={meeting.response === option}
      class:pending={pendingAnswer === option}
      aria-pressed={meeting.response === option}
      aria-label={variant === 'icons' ? label : undefined}
      title={variant === 'icons' ? label : undefined}
      disabled={pendingAnswer !== null}
      onclick={() => answer(option)}
    >
      {#if variant === 'icons'}<MeetingIcon name={icon} size={15} />{:else}{pendingAnswer === option ? '...' : label}{/if}
    </button>
  {/each}
</div>
{#if failureMessage && variant !== 'icons'}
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
    color: #ffffff;
  }
  button.chosen.accepted {
    background: var(--good);
    border-color: var(--good);
  }
  button.chosen.tentative {
    background: var(--warn);
    border-color: var(--warn);
  }
  button.chosen.declined {
    background: var(--bad);
    border-color: var(--bad);
  }
  .segmented {
    gap: 0;
    padding: 3px;
    border: 1px solid var(--border);
    border-radius: 999px;
    background: var(--background);
  }
  .segmented button {
    min-width: 64px;
    padding: 4px 14px;
    border: none;
    border-radius: 999px;
    background: transparent;
    font-size: 13px;
    font-weight: 600;
  }
  .segmented button:hover:not(.chosen) {
    background: var(--surface);
  }
  .segmented button.chosen.accepted {
    background: var(--good);
    color: #ffffff;
  }
  .segmented button.chosen.tentative {
    background: var(--warn);
    color: #ffffff;
  }
  .segmented button.chosen.declined {
    background: var(--bad);
    color: #ffffff;
  }
  /* One pill with three icon segments. */
  .icons {
    gap: 0;
    overflow: hidden;
    border: 1px solid var(--border);
    border-radius: 999px;
    background: var(--background);
    box-shadow: 0 1px 3px rgb(0 0 0 / 25%);
  }
  .icons button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 24px;
    padding: 0;
    border: none;
    border-radius: 0;
    background: transparent;
  }
  .icons button + button {
    border-left: 1px solid var(--border);
  }
  .icons button:hover:not(.chosen) {
    background: var(--surface);
  }
  .icons button.pending {
    animation: pending-pulse 0.9s ease-in-out infinite;
  }
  @keyframes pending-pulse {
    50% {
      opacity: 0.4;
    }
  }
  .answer-failure {
    position: relative;
    z-index: 1;
    margin: 4px 0 0;
    font-size: 12px;
  }
</style>
