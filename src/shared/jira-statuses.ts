import type { JiraItem, WorkItem } from './types.ts';

export interface StatusGroup {
  status: string;
  items: JiraItem[];
}

export interface StatusDefinition {
  name: string;
  color: string;
  // True when an issue of mine in this status waits on me, so it counts toward the badge.
  isActionable?: boolean;
}

// The list order is the workflow order; colors run from cool (early) to warm and green (late).
export const STATUS_DEFINITIONS: StatusDefinition[] = [
  { name: 'Open', color: '#64748b' },
  { name: 'To Do', color: '#78716c' },
  { name: 'Ready for grooming', color: '#a855f7' },
  { name: 'Ready for dev', color: '#6366f1' },
  { name: 'In design', color: '#ec4899' },
  { name: 'Test NOK', color: '#ef4444', isActionable: true },
  { name: 'In Progress', color: '#3b82f6' },
  { name: 'Awaiting Support', color: '#f59e0b' },
  { name: 'Code Review', color: '#06b6d4' },
  { name: 'Waiting to Merge', color: '#14b8a6' },
  { name: 'Ready for Test', color: '#84cc16' },
  { name: 'Testing', color: '#eab308' },
  { name: 'PO ACCEPTANCE', color: '#22c55e' },
];

// Status names are editable in Jira, so matching ignores letter case.
export const normalizeStatus = (status: string): string => status.toLowerCase();
const normalize = normalizeStatus;

const workflowIndexByStatus = new Map(
  STATUS_DEFINITIONS.map((definition, index) => [normalize(definition.name), index]),
);

const findDefinition = (status: string): StatusDefinition | undefined =>
  STATUS_DEFINITIONS[workflowIndexByStatus.get(normalize(status)) ?? -1];

export const statusColor = (status: string): string | null => findDefinition(status)?.color ?? null;

export const canonicalStatusName = (status: string): string => findDefinition(status)?.name ?? status;

export const isActionableStatus = (status: string): boolean => findDefinition(status)?.isActionable === true;

const isJiraItem = (item: WorkItem): item is JiraItem => item.source === 'jira';

const UNKNOWN_STATUS_RANK = STATUS_DEFINITIONS.length;

const rankOf = (status: string): number => workflowIndexByStatus.get(normalize(status)) ?? UNKNOWN_STATUS_RANK;

export const groupByStatus = (items: WorkItem[]): StatusGroup[] => {
  const groupsByStatus = new Map<string, StatusGroup>();
  for (const item of items.filter(isJiraItem)) {
    const groupKey = normalize(item.status);
    const group = groupsByStatus.get(groupKey) ?? { status: item.status, items: [] };
    group.items.push(item);
    groupsByStatus.set(groupKey, group);
  }
  // Array sort is stable, so statuses outside the workflow keep their order of appearance.
  return [...groupsByStatus.values()].sort((first, second) => rankOf(first.status) - rankOf(second.status));
};

// An unknown status is never before anything: its place in the workflow cannot be told.
export const isStatusBefore = (status: string, boundary: string): boolean => {
  const statusRank = workflowIndexByStatus.get(normalize(status));
  const boundaryRank = workflowIndexByStatus.get(normalize(boundary));
  return statusRank !== undefined && boundaryRank !== undefined && statusRank < boundaryRank;
};
