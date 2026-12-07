import { findMissingSetups, type MissingSetup } from './setup.ts';
import { loadTokenPresence } from './secure-store.ts';
import { loadSettings, onSettingsChanged } from './storage.ts';

export const createSetupState = () => {
  let missing = $state<MissingSetup[]>([]);

  const reload = () =>
    Promise.all([loadSettings(), loadTokenPresence()]).then(([settings, presence]) => {
      missing = findMissingSetups(settings, presence);
    });
  void reload();
  onSettingsChanged(() => void reload());

  return {
    get missing() {
      return missing;
    },
  };
};
