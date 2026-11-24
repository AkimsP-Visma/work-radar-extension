import { isCollapsed, toggleCollapsed } from './collapsed-groups.ts';
import { loadCollapsedStatuses, saveCollapsedStatuses } from './storage.ts';

export const createCollapsedState = () => {
  let collapsed = $state<string[]>([]);

  void loadCollapsedStatuses().then((loaded) => {
    collapsed = loaded;
  });

  return {
    isCollapsed: (status: string) => isCollapsed(collapsed, status),
    toggle: (status: string) => {
      collapsed = toggleCollapsed(collapsed, status);
      void saveCollapsedStatuses(collapsed);
    },
  };
};
