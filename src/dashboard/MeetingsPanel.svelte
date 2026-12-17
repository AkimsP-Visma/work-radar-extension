<script lang="ts">
  import { NOT_SIGNED_IN_FAILURE } from '../shared/calendar-failures.ts';
  import { firstUnfinishedIndex } from '../shared/meeting-time.ts';
  import { minuteClock } from '../shared/minute-clock.svelte.ts';
  import type { CalendarState } from '../shared/types.ts';
  import MeetingCard from './MeetingCard.svelte';
  import MeetingDetails from './MeetingDetails.svelte';

  const GOOGLE_CALENDAR_URL = 'https://calendar.google.com';
  const PLACEHOLDER_COUNT = 3;
  const NO_MEETINGS: CalendarState['meetings'] = [];

  // A null calendar means no meetings have been read yet.
  let { calendar, layout }: { calendar: CalendarState | null; layout: 'strip' | 'column' } = $props();

  const meetings = $derived(calendar?.meetings ?? NO_MEETINGS);
  let openMeetingId = $state<string | null>(null);
  // Looked up again on every snapshot, so the details show the response Google confirmed after an answer.
  const openMeeting = $derived(meetings.find((meeting) => meeting.id === openMeetingId) ?? null);

  let list = $state<HTMLElement>();
  let isInitialScrollDone = false;

  // Once only: later snapshots keep the user's scroll. A strip hidden at first scrolls when it first gets a width.
  const scrollToCurrentMeeting = () => {
    if (!list || isInitialScrollDone || list.clientWidth === 0 || meetings.length === 0) return;
    const index = firstUnfinishedIndex(meetings, minuteClock.nowMs);
    const card = index === -1 ? null : (list.children[index] as HTMLElement | undefined);
    list.scrollLeft = card ? card.offsetLeft - Number.parseFloat(getComputedStyle(list).paddingLeft) : list.scrollWidth;
    isInitialScrollDone = true;
  };

  $effect(() => {
    if (layout !== 'strip' || !list) return;
    const observer = new ResizeObserver(scrollToCurrentMeeting);
    observer.observe(list);
    return () => observer.disconnect();
  });

  $effect(() => {
    if (layout === 'strip' && meetings.length > 0) scrollToCurrentMeeting();
  });
</script>

<section class="meetings {layout}">
  <h2>Today {#if calendar}<span class="muted">({meetings.length})</span>{/if}</h2>
  {#if !calendar}
    <p class="muted" role="status">Loading meetings...</p>
    <div class="list" aria-hidden="true">
      {#each { length: PLACEHOLDER_COUNT } as _, index (index)}
        <div class="placeholder" style:animation-delay="{index * 150}ms"></div>
      {/each}
    </div>
  {:else if calendar.failure}
    <p class="failure">
      <span class="error" role="alert">{calendar.failure}</span>
      {#if calendar.failure === NOT_SIGNED_IN_FAILURE}
        <a href={GOOGLE_CALENDAR_URL} target="_blank" rel="noopener noreferrer">Open Google Calendar</a>
      {/if}
    </p>
  {:else if meetings.length === 0}
    <p class="muted">No meetings today.</p>
  {:else}
    <div class="list" bind:this={list}>
      {#each meetings as meeting (meeting.id)}
        <MeetingCard {meeting} nowMs={minuteClock.nowMs} onOpen={() => (openMeetingId = meeting.id)} />
      {/each}
    </div>
  {/if}
</section>

{#if openMeeting}
  <MeetingDetails meeting={openMeeting} onClose={() => (openMeetingId = null)} />
{/if}

<style>
  h2 {
    margin: 28px 0 8px;
    font-size: 16px;
  }
  .failure {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }
  .list {
    display: grid;
    gap: 8px;
  }
  .placeholder {
    height: 72px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface);
    animation: placeholder-pulse 1.4s ease-in-out infinite;
  }
  /* Deliberately ignores prefers-reduced-motion: the movement is what says the meetings are on their way. */
  @keyframes placeholder-pulse {
    50% {
      opacity: 0.4;
    }
  }
  .strip .list {
    position: relative;
    grid-auto-flow: column;
    grid-auto-columns: 240px;
    overflow-x: auto;
    padding: 4px 4px 8px;
    scroll-padding-inline: 4px;
  }
</style>
