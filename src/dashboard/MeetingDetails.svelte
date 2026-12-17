<script lang="ts">
  import { descriptionParts } from '../shared/description-text.ts';
  import { formatMeetingDate, formatTimeRange } from '../shared/meeting-time.ts';
  import type { Meeting } from '../shared/types.ts';
  import { isWebAddress } from '../shared/url.ts';
  import MeetingAnswers from './MeetingAnswers.svelte';
  import { openMeetWindow } from './open-meet.ts';

  let { meeting, onClose }: { meeting: Meeting; onClose: () => void } = $props();
  let dialog: HTMLDialogElement;

  const parts = $derived(descriptionParts(meeting.description));

  $effect(() => {
    dialog.showModal();
  });

  // A click on the dialog element itself, not on its content, lands on the backdrop around it.
  const closeOnBackdrop = (event: MouseEvent) => {
    if (event.target === dialog) dialog.close();
  };
</script>

<dialog bind:this={dialog} onclose={onClose} onclick={closeOnBackdrop} aria-labelledby="meeting-title">
  <div class="content">
    <header>
      <h2 id="meeting-title">{meeting.title}</h2>
      <button type="button" class="close" aria-label="Close" onclick={() => dialog.close()}>×</button>
    </header>
    <p class="when">{formatMeetingDate(meeting)}, {formatTimeRange(meeting)}</p>
    {#if meeting.room}<p><span class="muted">Room</span> {meeting.room}</p>{/if}
    {#if meeting.organizer}
      <p><span class="muted">Organizer</span> {meeting.organizer.name ?? meeting.organizer.email}
        {#if meeting.organizer.name}<span class="muted">({meeting.organizer.email})</span>{/if}
      </p>
    {/if}

    <div class="actions">
      {#if meeting.meetUrl}
        {@const meetUrl = meeting.meetUrl}
        <button type="button" class="primary" onclick={() => openMeetWindow(meetUrl)}>Join</button>
      {/if}
      {#if isWebAddress(meeting.eventUrl)}
        <a href={meeting.eventUrl} target="_blank" rel="noopener noreferrer">Open in Google Calendar</a>
      {/if}
    </div>
    {#if meeting.canAnswer}
      <div class="answer-row"><span class="muted">Going?</span> <MeetingAnswers {meeting} /></div>
    {/if}

    {#if parts.length}
      <div class="description">{#each parts as part, index (index)}{#if part.href}<a href={part.href} target="_blank" rel="noopener noreferrer">{part.text}</a>{:else}{part.text}{/if}{/each}</div>
    {/if}
  </div>
</dialog>

<style>
  dialog {
    width: min(640px, calc(100vw - 48px));
    max-height: calc(100vh - 96px);
    padding: 0;
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--background);
    color: var(--text);
  }
  dialog::backdrop {
    background: rgb(0 0 0 / 45%);
  }
  .content {
    padding: 16px 20px 20px;
  }
  header {
    display: flex;
    align-items: flex-start;
    gap: 12px;
  }
  h2 {
    flex: 1;
    margin: 0;
    font-size: 18px;
  }
  .close {
    padding: 0 8px;
    font-size: 18px;
    line-height: 1.4;
  }
  p {
    margin: 6px 0;
  }
  .when {
    font-variant-numeric: tabular-nums;
  }
  .actions,
  .answer-row {
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 12px 0;
  }
  .description {
    margin-top: 12px;
    padding-top: 12px;
    border-top: 1px solid var(--border);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
</style>
