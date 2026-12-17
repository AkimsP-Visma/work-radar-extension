<script lang="ts">
  import { createCalendarSettingState } from '../shared/calendar-setting-state.svelte.ts';
  import { createCollapsedState } from '../shared/collapsed-state.svelte.ts';
  import { formatAge } from '../shared/format-age.ts';
  import { meetingsView } from '../shared/meetings-view.ts';
  import { requestRefresh } from '../shared/messages.ts';
  import { pullRequestReadyReason } from '../shared/ready-to-move.ts';
  import { SECTION_DEFINITIONS } from '../shared/sections.ts';
  import RadarBackdrop from '../shared/RadarBackdrop.svelte';
  import SetupNotice from '../shared/SetupNotice.svelte';
  import VersionLabel from '../shared/VersionLabel.svelte';
  import { createSnapshotState } from '../shared/snapshot-state.svelte.ts';
  import type { SectionKey, SourceName } from '../shared/types.ts';
  import { createWorkflowListState } from '../shared/workflow-list-state.svelte.ts';
  import ItemCard from './ItemCard.svelte';
  import JiraStatusGroups from './JiraStatusGroups.svelte';
  import MeetingsPanel from './MeetingsPanel.svelte';
  import WorkflowSection from './WorkflowSection.svelte';

  const COLUMNS: SourceName[] = ['github', 'jira'];
  const COLUMN_TITLES: Record<SourceName, string> = { github: 'GitHub', jira: 'Jira' };
  // A pull request awaiting my review waits on a review, not on a move of mine.
  const READINESS_SECTIONS: SectionKey[] = ['authored', 'assigned'];

  const snapshotState = createSnapshotState();
  const collapsedState = createCollapsedState();
  const workflowList = createWorkflowListState();
  const calendarSetting = createCalendarSettingState();
  let isRefreshing = $state(false);

  const refresh = async () => {
    isRefreshing = true;
    await requestRefresh();
    isRefreshing = false;
  };
</script>

<RadarBackdrop isAlert={snapshotState.hasWaitingItems} isCentered />

<main>
  <header>
    <h1>Work Radar</h1>
    {#if snapshotState.current}
      <span class="muted">Updated {formatAge(snapshotState.current.refreshedAt)} ago</span>
    {/if}
    <button onclick={refresh} disabled={isRefreshing}>{isRefreshing ? 'Refreshing...' : 'Refresh'}</button>
  </header>

  <SetupNotice />

  {#if snapshotState.current}
    {@const meetings = meetingsView(calendarSetting.isEnabled, snapshotState.current.calendar)}
    {@const calendar = meetings.kind === 'ready' ? meetings.calendar : null}
    {#if meetings.kind !== 'hidden'}
      <div class="meetings-strip"><MeetingsPanel {calendar} layout="strip" /></div>
    {/if}
    <div class="columns">
      {#each COLUMNS as column (column)}
        {@const failureMessage = snapshotState.current.errors[column]}
        <div class="column">
          {#if failureMessage}
            <section>
              <h2>{COLUMN_TITLES[column]}</h2>
              <p class="error" role="alert">{failureMessage}</p>
            </section>
          {:else}
            {#each SECTION_DEFINITIONS.filter((section) => section.source === column) as { key, title, isHiddenWhenEmpty } (key)}
              <!-- A snapshot stored before a section existed has no list for it. -->
              {@const items = snapshotState.current.sections[key] ?? []}
              {#if items.length > 0 || !isHiddenWhenEmpty}
              <section>
                <h2>{title} <span class="muted">({items.length})</span></h2>
                {#if column === 'jira'}
                  <JiraStatusGroups
                    {items}
                    {collapsedState}
                    pullRequestCounts={snapshotState.current.pullRequestCounts}
                    isReadinessShown={key === 'jiraAssigned'}
                  />
                {:else}
                  {#each items as item (item.id)}
                    <ItemCard
                      {item}
                      readyReason={READINESS_SECTIONS.includes(key) && item.source === 'github' ? pullRequestReadyReason(item) : null}
                    />
                  {:else}
                    <p class="muted">Nothing here.</p>
                  {/each}
                {/if}
              </section>
              {/if}
            {/each}
            {#if column === 'github'}
              <!-- A snapshot stored before workflows existed has none. -->
              <WorkflowSection {workflowList} statuses={snapshotState.current.workflows ?? []} />
            {/if}
          {/if}
        </div>
      {/each}
      {#if meetings.kind !== 'hidden'}
        <div class="meetings-column"><MeetingsPanel {calendar} layout="column" /></div>
      {/if}
    </div>
  {:else}
    <p class="muted">Nothing loaded yet.</p>
  {/if}

  <VersionLabel />
</main>

<style>
  main {
    padding: 24px 32px 48px;
  }
  header {
    display: flex;
    align-items: center;
    gap: 16px;
  }
  h1 {
    margin: 0;
    flex: 1;
  }
  h2 {
    margin: 28px 0 8px;
    font-size: 16px;
  }
  /* Two columns (GitHub left, Jira right) once each can have 560px; otherwise they stack. */
  .columns {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 560px), 1fr));
    gap: 0 40px;
    align-items: start;
  }
  /* The meetings are a strip above the columns, or a third column once the window is very wide. */
  .meetings-column {
    display: none;
  }
  @media (min-width: 2400px) {
    .columns {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(360px, 0.6fr);
    }
    .meetings-strip {
      display: none;
    }
    .meetings-column {
      display: block;
    }
  }
</style>
