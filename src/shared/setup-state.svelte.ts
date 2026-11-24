import { findMissingSetups, type MissingSetup } from './setup.ts';
import { loadSettings, onSettingsChanged } from './storage.ts';

export const createSetupState = () => {
  let missing = $state<MissingSetup[]>([]);

  const reload = () => loadSettings().then((settings) => {
    missing = findMissingSetups(settings);
  });
  void reload();
  onSettingsChanged(() => void reload());

  return {
    get missing() {
      return missing;
    },
  };
};
