<script lang="ts">
  import { descriptionParts } from '../shared/description-text.ts';
  import {
    formatMeetingDate,
    formatMeetingLength,
    formatTimeRange,
    meetingNote,
    meetingTimeState,
    type MeetingTimeState,
  } from '../shared/meeting-time.ts';
  import { minuteClock } from '../shared/minute-clock.svelte.ts';
  import type { Meeting } from '../shared/types.ts';
  import { isWebAddress } from '../shared/url.ts';
  import MeetingAnswers from './MeetingAnswers.svelte';
  import MeetingIcon from './MeetingIcon.svelte';
  import { openMeetWindow } from './open-meet.ts';

  const STATE_LABELS: Record<MeetingTimeState, string> = {
    ended: 'Ended',
    running: 'Now',
    soon: 'Starting soon',
    coming: 'Later today',
  };

  let { meeting, onClose }: { meeting: Meeting; onClose: () => void } = $props();
  let dialog: HTMLDialogElement;

  const parts = $derived(descriptionParts(meeting.description));
  const timeState = $derived(meetingTimeState(meeting, minuteClock.nowMs));
  const note = $derived(meetingNote(meeting, minuteClock.nowMs));
  const meetHost = $derived(meeting.meetUrl && isWebAddress(meeting.meetUrl) ? new URL(meeting.meetUrl).host + new URL(meeting.meetUrl).pathname : null);

  $effect(() => {
    dialog.showModal();
  });

  // A click on the dialog element itself, not on its content, lands on the backdrop around it.
  const closeOnBackdrop = (event: MouseEvent) => {
    if (event.target === dialog) dialog.close();
  };
</script>

<dialog bind:this={dialog} class={timeState} onclose={onClose} onclick={closeOnBackdrop} aria-labelledby="meeting-title">
  <div class="content">
    <header>
      <span class="state">
        <span class="dot"></span>{STATE_LABELS[timeState]}{#if note}<span class="note">· {note}</span>{/if}
      </span>
      <button type="button" class="close" aria-label="Close" onclick={() => dialog.close()}><MeetingIcon name="close" /></button>
    </header>
    <h2 id="meeting-title" class:declined={meeting.response === 'declined'}>{meeting.title}</h2>

    <ul class="facts">
      <li>
        <MeetingIcon name="calendar" />
        <span>{formatMeetingDate(meeting)} <span class="separator">·</span> <strong>{formatTimeRange(meeting)}</strong> <span class="muted">({formatMeetingLength(meeting)})</span></span>
      </li>
      {#if meeting.room}
        <li><MeetingIcon name="pin" /><span>{meeting.room}</span></li>
      {/if}
      {#if meeting.organizer}
        <li>
          <MeetingIcon name="person" />
          <span>
            {meeting.organizer.name ?? meeting.organizer.email}
            {#if meeting.organizer.name}<span class="muted">{meeting.organizer.email}</span>{/if}
            <span class="muted">· organizer</span>
          </span>
        </li>
      {/if}
    </ul>

    <!-- Unlike the card, the dialog keeps Join after the end: a meeting often runs over. -->
    {#if meeting.meetUrl}
      {@const meetUrl = meeting.meetUrl}
      <div class="join-row">
        <button type="button" class="join" onclick={() => openMeetWindow(meetUrl)}>
          <MeetingIcon name="video" size={18} /> Join with Google Meet
        </button>
        {#if meetHost}<span class="meet-host muted">{meetHost}</span>{/if}
      </div>
    {/if}

    {#if meeting.canAnswer}
      <div class="answer-row">
        <span>Going?</span>
        <MeetingAnswers {meeting} variant="segmented" />
      </div>
    {/if}

    {#if parts.length}
      <div class="description">{#each parts as part, index (index)}{#if part.href}<a href={part.href} target="_blank" rel="noopener noreferrer">{part.text}</a>{:else}{part.text}{/if}{/each}</div>
    {/if}

    {#if isWebAddress(meeting.eventUrl)}
      <footer>
        <a class="calendar-link" href={meeting.eventUrl} target="_blank" rel="noopener noreferrer">
          Open in Google Calendar <MeetingIcon name="external" size={14} />
        </a>
      </footer>
    {/if}
  </div>
</dialog>

<style>
  dialog {
    --tone: var(--meeting-coming);
    width: min(600px, calc(100vw - 48px));
    max-height: calc(100vh - 96px);
    padding: 0;
    border: 1px solid color-mix(in srgb, var(--tone) 35%, var(--border));
    border-top: 4px solid var(--tone);
    border-radius: 14px;
    background: linear-gradient(180deg, color-mix(in srgb, var(--tone) 10%, var(--background)) 0, var(--background) 140px);
    color: var(--text);
    box-shadow: 0 24px 64px rgb(0 0 0 / 35%);
    animation: dialog-in 160ms ease-out;
  }
  dialog.running,
  dialog.soon {
    --tone: var(--meeting-running);
  }
  dialog.ended {
    --tone: var(--meeting-ended);
  }
  dialog::backdrop {
    background: rgb(0 0 0 / 50%);
    backdrop-filter: blur(3px);
    animation: backdrop-in 160ms ease-out;
  }
  @keyframes dialog-in {
    from {
      opacity: 0;
      transform: translateY(8px) scale(0.98);
    }
  }
  @keyframes backdrop-in {
    from {
      opacity: 0;
    }
  }
  .content {
    padding: 18px 24px 24px;
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .state {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 2px 10px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--tone) 18%, transparent);
    color: var(--tone);
    font-size: 12px;
    font-weight: 600;
  }
  .dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--tone);
  }
  dialog.running .dot,
  dialog.soon .dot {
    animation: dot-pulse 1.6s ease-in-out infinite;
  }
  @keyframes dot-pulse {
    50% {
      opacity: 0.3;
    }
  }
  .note {
    font-weight: 400;
  }
  .close {
    display: inline-flex;
    padding: 6px;
    border: none;
    border-radius: 8px;
    background: transparent;
    color: var(--muted);
  }
  .close:hover {
    background: var(--surface);
    color: var(--text);
  }
  h2 {
    margin: 10px 0 14px;
    font-size: 22px;
    line-height: 1.25;
  }
  h2.declined {
    text-decoration: line-through;
    opacity: 0.6;
  }
  .facts {
    display: grid;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .facts li {
    display: flex;
    align-items: flex-start;
    gap: 10px;
  }
  .facts li > :global(svg) {
    flex-shrink: 0;
    margin-top: 2px;
    color: var(--muted);
  }
  .facts .muted {
    margin-left: 4px;
  }
  .separator {
    color: var(--muted);
  }
  strong {
    font-variant-numeric: tabular-nums;
  }
  .join-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
    margin-top: 20px;
  }
  .join {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 9px 18px;
    border: none;
    border-radius: 10px;
    background: var(--tone);
    color: #ffffff;
    font-weight: 600;
    box-shadow: 0 4px 14px color-mix(in srgb, var(--tone) 40%, transparent);
  }
  .join:hover {
    filter: brightness(1.08);
  }
  .calendar-link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    text-decoration: none;
  }
  .calendar-link:hover {
    text-decoration: underline;
  }
  .meet-host {
    font-size: 12px;
  }
  footer {
    display: flex;
    justify-content: flex-end;
    margin-top: 16px;
    padding-top: 12px;
    border-top: 1px solid var(--border);
  }
  .answer-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 20px;
    padding: 10px 14px;
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--surface);
    font-weight: 600;
  }
  .description {
    max-height: 40vh;
    overflow-y: auto;
    margin-top: 16px;
    padding: 12px 14px;
    border-radius: 10px;
    background: var(--surface);
    color: color-mix(in srgb, var(--text) 85%, var(--muted));
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
</style>
