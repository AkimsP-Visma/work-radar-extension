import { loadSettings, onSettingsChanged } from './storage.ts';

export const createCalendarSettingState = () => {
  let isEnabled = $state<boolean | null>(null);

  const reload = () =>
    loadSettings().then((settings) => {
      isEnabled = settings.isCalendarEnabled;
    });
  void reload();
  onSettingsChanged(() => void reload());

  return {
    get isEnabled() {
      return isEnabled;
    },
  };
};
