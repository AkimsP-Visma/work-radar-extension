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
  };
}

const mapJiraIssue = (issue: JiraIssuePayload, baseUrl: string): JiraItem => ({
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
  updatedAt: issue.fields.updated,
});

export const mapJiraIssues = (issues: JiraIssuePayload[], baseUrl: string): JiraItem[] =>
  issues.map((issue) => mapJiraIssue(issue, baseUrl));
