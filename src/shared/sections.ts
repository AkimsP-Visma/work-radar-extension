import type { SectionKey, SourceName } from './types.ts';

export interface SectionDefinition {
  key: SectionKey;
  source: SourceName;
  title: string;
  isHiddenWhenEmpty?: boolean;
}

export const SECTION_DEFINITIONS: SectionDefinition[] = [
  { key: 'reviewRequested', source: 'github', title: 'Awaiting my review' },
  { key: 'authored', source: 'github', title: 'My open pull requests' },
  { key: 'assigned', source: 'github', title: 'Assigned to me', isHiddenWhenEmpty: true },
  { key: 'jiraAssigned', source: 'jira', title: 'Jira: assigned to me' },
  { key: 'jiraFilter', source: 'jira', title: 'Jira: my filter', isHiddenWhenEmpty: true },
];
