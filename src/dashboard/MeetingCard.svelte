<script lang="ts">
  import { formatTimeRange, meetingNote, meetingTimeState } from '../shared/meeting-time.ts';
  import type { Meeting } from '../shared/types.ts';
  import MeetingAnswers from './MeetingAnswers.svelte';
  import { openMeetWindow } from './open-meet.ts';

  let { meeting, nowMs, onOpen }: { meeting: Meeting; nowMs: number; onOpen: () => void } = $props();

  const timeState = $derived(meetingTimeState(meeting, nowMs));
  const note = $derived(meetingNote(meeting, nowMs));
  const isJoinShown = $derived(meeting.meetUrl !== null && timeState !== 'ended');
  const isAnswerShown = $derived(meeting.canAnswer && meeting.response === 'notAnswered');
</script>

<article class="meeting {timeState} {meeting.response}">
  <div class="time">
    <span>{formatTimeRange(meeting)}</span>
    {#if note}<span class="note">{note}</span>{/if}
  </div>
  <!-- The title button stretches over the whole card, so a click anywhere but on another button opens the details. -->
  <button type="button" class="title" onclick={onOpen}>{meeting.title}</button>
  {#if meeting.room}<div class="room">{meeting.room}</div>{/if}
  {#if isJoinShown || isAnswerShown}
    <div class="actions">
      {#if isJoinShown && meeting.meetUrl}
        {@const meetUrl = meeting.meetUrl}
        <button type="button" class="join" onclick={() => openMeetWindow(meetUrl)}>Join</button>
      {/if}
      {#if isAnswerShown}<MeetingAnswers {meeting} />{/if}
    </div>
  {/if}
</article>

<style>
  article {
    --tone: var(--meeting-coming);
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    padding: 8px 10px 8px 14px;
    border: 1px solid var(--tone);
    border-radius: 8px;
    background: color-mix(in srgb, var(--tone) 16%, var(--background));
  }
  article::before {
    content: '';
    position: absolute;
    inset: 0 auto 0 0;
    width: 4px;
    border-radius: 8px 0 0 8px;
    background: var(--tone);
  }
  article.running,
  article.soon {
    --tone: var(--meeting-running);
  }
  article.ended {
    --tone: var(--meeting-ended);
  }
  article.notAnswered {
    background: var(--background);
    border-width: 2px;
  }
  article.tentative {
    background: repeating-linear-gradient(
      135deg,
      color-mix(in srgb, var(--tone) 22%, var(--background)) 0 6px,
      var(--background) 6px 12px
    );
  }
  article.declined {
    border-style: dashed;
    background: var(--background);
  }
  article.declined .title {
    text-decoration: line-through;
    opacity: 0.6;
  }
  /* Deliberately ignores prefers-reduced-motion: the pulse says the meeting starts now. */
  article.soon {
    animation: soon-pulse 2s ease-in-out infinite;
  }
  @keyframes soon-pulse {
    50% {
      box-shadow: 0 0 0 4px color-mix(in srgb, var(--meeting-running) 35%, transparent);
    }
  }
  .time {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    color: var(--muted);
  }
  .note {
    color: var(--tone);
    font-weight: 600;
  }
  .title {
    all: unset;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    cursor: pointer;
  }
  .title::after {
    content: '';
    position: absolute;
    inset: 0;
  }
  .title:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .room {
    font-size: 12px;
    color: var(--muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-top: 4px;
  }
  .join {
    position: relative;
    z-index: 1;
    padding: 2px 12px;
    font-size: 12px;
  }
  article.soon .join,
  article.running .join {
    background: var(--meeting-running);
    border-color: var(--meeting-running);
    color: #ffffff;
    font-weight: 600;
  }
  article.soon .join {
    padding: 4px 18px;
    font-size: 14px;
  }
</style>
