<script lang="ts">
  import { formatTimeRange, meetingNote, meetingTimeState } from '../shared/meeting-time.ts';
  import type { Meeting } from '../shared/types.ts';
  import MeetingAnswers from './MeetingAnswers.svelte';
  import MeetingIcon from './MeetingIcon.svelte';
  import { openMeetWindow } from './open-meet.ts';

  let { meeting, nowMs, onOpen }: { meeting: Meeting; nowMs: number; onOpen: () => void } = $props();

  const timeState = $derived(meetingTimeState(meeting, nowMs));
  const note = $derived(meetingNote(meeting, nowMs));
  const isJoinShown = $derived(meeting.meetUrl !== null && timeState !== 'ended');
  const isAnswerShown = $derived(meeting.canAnswer && meeting.response === 'notAnswered');
  let hoverFailure = $state<string | null>(null);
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
  {#if hoverFailure}<p class="error hover-failure" role="alert">{hoverFailure}</p>{/if}
  <!-- Hover controls sit in fixed corners, whatever the title length or the Meet link: Join top right, answers bottom right. -->
  {#if meeting.meetUrl}
    {@const meetUrl = meeting.meetUrl}
    <button type="button" class="hover-control join-tool" aria-label="Join" title="Join" onclick={() => openMeetWindow(meetUrl)}>
      <MeetingIcon name="video" size={16} />
    </button>
  {/if}
  {#if meeting.canAnswer}
    <div class="hover-control answer-tool">
      <MeetingAnswers {meeting} variant="icons" bind:failureMessage={hoverFailure} />
    </div>
  {/if}
</article>

<style>
  article {
    --tone: var(--meeting-coming);
    /* The plain color under the card's fill pattern, which the hover column fades into. */
    --card-fill: color-mix(in srgb, var(--tone) 16%, var(--background));
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    padding: 8px 10px 8px 14px;
    border: 1px solid var(--tone);
    border-radius: 8px;
    background: var(--card-fill);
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
  article.notAnswered,
  article.declined {
    --card-fill: var(--background);
  }
  article.tentative {
    --card-fill: color-mix(in srgb, var(--tone) 11%, var(--background));
  }
  article.notAnswered {
    background: var(--card-fill);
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
    background: var(--card-fill);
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
  .hover-failure {
    position: relative;
    z-index: 1;
    margin: 4px 0 0;
    font-size: 12px;
  }
  .hover-control {
    position: absolute;
    right: 5px;
    z-index: 1;
    opacity: 0;
    pointer-events: none;
    transition: opacity 120ms ease-out;
  }
  .join-tool {
    top: 5px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 26px;
    padding: 0;
    border: none;
    border-radius: 999px;
    background: var(--tone);
    color: #ffffff;
    box-shadow: 0 1px 3px rgb(0 0 0 / 25%);
  }
  .answer-tool {
    bottom: 5px;
  }
  /* A fade behind the hover controls, so they read over any title. It takes no clicks: the card still opens. */
  article::after {
    content: '';
    position: absolute;
    inset: 0 0 0 auto;
    z-index: 0;
    width: 140px;
    border-radius: 0 8px 8px 0;
    background: linear-gradient(
      90deg,
      transparent,
      color-mix(in srgb, var(--card-fill) 75%, transparent) 45%,
      color-mix(in srgb, var(--card-fill) 92%, transparent)
    );
    opacity: 0;
    pointer-events: none;
    transition: opacity 120ms ease-out;
  }
  article:hover:has(.hover-control)::after,
  article:focus-within:has(.hover-control)::after {
    opacity: 1;
  }
  /* The answer pill stays while an answer is on its way, so its result does not disappear with the pointer. */
  article:hover .hover-control,
  article:focus-within .hover-control,
  .answer-tool:has(button:disabled) {
    opacity: 1;
  }
  article:hover .hover-control,
  article:hover .hover-control :global(button),
  article:focus-within .hover-control,
  article:focus-within .hover-control :global(button),
  .answer-tool:has(button:disabled) :global(button) {
    pointer-events: auto;
  }
  /* The camera takes the corner where the time note is. */
  article:hover:has(.join-tool) .note {
    visibility: hidden;
  }
  /* On hover the pill replaces the card's text answer buttons; the keyboard keeps both reachable. */
  article:hover .actions :global(.answers) {
    visibility: hidden;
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
