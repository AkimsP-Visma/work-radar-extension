import type { SectionKey, SourceName } from './types.ts';

export const SECTION_DEFINITIONS: { key: SectionKey; source: SourceName; title: string }[] = [
  { key: 'reviewRequested', source: 'github', title: 'Awaiting my review' },
  { key: 'authored', source: 'github', title: 'My open pull requests' },
  { key: 'jiraAssigned', source: 'jira', title: 'Jira: assigned to me' },
  { key: 'jiraFilter', source: 'jira', title: 'Jira: my filter' },
];
