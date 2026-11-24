import { planAnnouncements } from '../shared/announcements.ts';
import { loadKnownIds, saveKnownIds } from '../shared/storage.ts';
import type { Snapshot } from '../shared/types.ts';
import type { WaitingItem } from '../shared/waiting.ts';

const ICON_URL = 'icon-128.png';
const MAX_SINGLE_NOTIFICATIONS = 3;
export const SUMMARY_NOTIFICATION_ID = 'summary';

const notify = (id: string, title: string, message: string): void => {
  chrome.notifications.create(id, { type: 'basic', iconUrl: ICON_URL, title, message });
};

// The notification id is the item's URL, so a click can open it without the worker keeping any state.
const announceOne = ({ item, reason }: WaitingItem): void => notify(item.url, reason, item.title);

const announce = (waiting: WaitingItem[]): void => {
  if (waiting.length === 0) return;
  if (waiting.length > MAX_SINGLE_NOTIFICATIONS) {
    notify(SUMMARY_NOTIFICATION_ID, 'Work Radar', `${waiting.length} new items wait on you`);
    return;
  }
  waiting.forEach(announceOne);
};

export const announceNewItems = async (snapshot: Snapshot): Promise<void> => {
  const plan = planAnnouncements(await loadKnownIds(), snapshot);
  // Remember before showing, so a crash in between cannot announce the same items twice.
  if (plan.knownIds) await saveKnownIds(plan.knownIds);
  announce(plan.announce);
};
