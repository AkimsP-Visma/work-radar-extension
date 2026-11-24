import { normalizeStatus } from './jira-statuses.ts';

export const isCollapsed = (collapsed: string[], status: string): boolean =>
  collapsed.includes(normalizeStatus(status));

export const toggleCollapsed = (collapsed: string[], status: string): string[] => {
  const key = normalizeStatus(status);
  return collapsed.includes(key) ? collapsed.filter((entry) => entry !== key) : [...collapsed, key];
};
