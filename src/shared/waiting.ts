import { canonicalStatusName, isActionableStatus } from './jira-statuses.ts';
import type { JiraItem, Snapshot, SourceName, WorkItem } from './types.ts';

export interface WaitingItem {
  item: WorkItem;
  reason: string;
}

export const REVIEW_REASON = 'Review requested';

const SOURCE_LABELS: Record<SourceName, string> = { github: 'GitHub', jira: 'Jira' };

// The one definition of what waits on me: requested reviews and my Jira issues in an actionable status.
export const waitingItems = (snapshot: Snapshot): WaitingItem[] => {
  const reviews = snapshot.sections.reviewRequested.map((item) => ({ item, reason: REVIEW_REASON }));
  const actionableIssues = snapshot.sections.jiraAssigned
    .filter((item): item is JiraItem => item.source === 'jira' && isActionableStatus(item.status))
    .map((item) => ({ item, reason: canonicalStatusName(item.status) }));
  return [...reviews, ...actionableIssues];
};

const countByReason = (waiting: WaitingItem[]): Map<string, number> => {
  const counts = new Map<string, number>();
  for (const { reason } of waiting) counts.set(reason, (counts.get(reason) ?? 0) + 1);
  return counts;
};

const failureLines = (snapshot: Snapshot): string[] =>
  (Object.keys(SOURCE_LABELS) as SourceName[])
    .filter((source) => snapshot.errors[source])
    .map((source) => `${SOURCE_LABELS[source]} failed: ${snapshot.errors[source]}`);

export const badgeTitle = (snapshot: Snapshot): string => {
  const failures = failureLines(snapshot);
  if (failures.length > 0) return ['Work Radar', ...failures].join('\n');

  const counts = [...countByReason(waitingItems(snapshot))].map(([reason, count]) => `${reason}: ${count}`);
  return ['Work Radar', ...(counts.length > 0 ? counts : ['Nothing waits on you'])].join('\n');
};
