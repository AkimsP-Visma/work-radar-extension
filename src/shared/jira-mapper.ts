import type { JiraItem } from './types.ts';
import { withoutTrailingSlash } from './url.ts';

export interface JiraIssuePayload {
  key: string;
  fields: {
    summary: string;
    status: { name: string; statusCategory: { key: string } };
    priority: { name: string } | null;
    issuetype: { name: string };
    labels: string[];
    updated: string;
    // Custom fields such as Flagged are keyed by an id that differs per Jira site.
    [customField: string]: unknown;
  };
}

// Jira lists the flag as an array that holds one entry while the issue is flagged.
const readIsFlagged = (issue: JiraIssuePayload, flaggedFieldId: string | null): boolean =>
  flaggedFieldId !== null && Array.isArray(issue.fields[flaggedFieldId]) && issue.fields[flaggedFieldId].length > 0;

const mapJiraIssue = (issue: JiraIssuePayload, baseUrl: string, flaggedFieldId: string | null): JiraItem => ({
  source: 'jira',
  id: issue.key,
  key: issue.key,
  title: issue.fields.summary,
  url: `${withoutTrailingSlash(baseUrl)}/browse/${issue.key}`,
  status: issue.fields.status.name,
  statusCategory: issue.fields.status.statusCategory.key,
  priority: issue.fields.priority?.name ?? null,
  issueType: issue.fields.issuetype.name,
  labels: issue.fields.labels.map((name) => ({ name, color: null })),
  isFlagged: readIsFlagged(issue, flaggedFieldId),
  updatedAt: issue.fields.updated,
});

export const mapJiraIssues = (issues: JiraIssuePayload[], baseUrl: string, flaggedFieldId: string | null = null): JiraItem[] =>
  issues.map((issue) => mapJiraIssue(issue, baseUrl, flaggedFieldId));
