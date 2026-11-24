import type { Snapshot } from './types.ts';
import { waitingItems, type WaitingItem } from './waiting.ts';

export interface AnnouncementPlan {
  announce: WaitingItem[];
  // Ids to remember for the next refresh; null while nothing has been recorded yet.
  knownIds: string[] | null;
}

// A failed refresh has empty sections, so comparing against it would announce everything on recovery.
// The first refresh has nothing to compare with and would announce the whole backlog.
export const planAnnouncements = (knownIds: string[] | null, snapshot: Snapshot): AnnouncementPlan => {
  const hasFailure = Object.keys(snapshot.errors).length > 0;
  if (hasFailure) return { announce: [], knownIds };

  const waiting = waitingItems(snapshot);
  const currentIds = waiting.map(({ item }) => item.id);
  if (knownIds === null) return { announce: [], knownIds: currentIds };

  const known = new Set(knownIds);
  return { announce: waiting.filter(({ item }) => !known.has(item.id)), knownIds: currentIds };
};
