import { loadSnapshot, onSnapshotChanged } from './storage.ts';
import type { Snapshot } from './types.ts';
import { waitingItems } from './waiting.ts';

export const createSnapshotState = () => {
  let snapshot = $state<Snapshot | null>(null);

  void loadSnapshot().then((loaded) => {
    snapshot = loaded;
  });
  onSnapshotChanged((changed) => {
    snapshot = changed;
  });

  return {
    get current() {
      return snapshot;
    },
    get hasWaitingItems() {
      return snapshot !== null && waitingItems(snapshot).length > 0;
    },
  };
};
