import { loadSnapshot, onSnapshotChanged } from './storage.ts';
import type { Snapshot } from './types.ts';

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
  };
};
