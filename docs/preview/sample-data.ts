import { toggleCollapsed } from '../../src/shared/collapsed-groups.ts';
import { setToken } from '../../src/shared/secure-store.ts';
import { saveCollapsedStatuses, saveSettings, saveSnapshot, saveWorkflowRefs } from '../../src/shared/storage.ts';
import type { GithubItem, JiraItem, Label, Snapshot, WorkflowStatus } from '../../src/shared/types.ts';

const MINUTE_MS = 60_000;
const HOUR = 60;
const DAY = 24 * HOUR;
// Ages are counted in minutes back from the moment the page opens, so the screenshot always reads the same.
const ago = (minutes: number): string => new Date(Date.now() - minutes * MINUTE_MS).toISOString();

// Colors are the ones these labels have on GitHub.
const LABELS = {
  claudeReview: { name: 'claude-review', color: '#5319e7' },
  sonar: { name: 'sonar', color: '#fbca04' },
  readyToGo: { name: 'G2G', color: '#5cc933' },
  needsHumanReview: { name: 'needs-human-review', color: '#ed5b62' },
} satisfies Record<string, Label>;
const jiraLabel = (name: string): Label => ({ name, color: null });

const pullRequest = (number: number, fields: Partial<GithubItem>): GithubItem => ({
  source: 'github',
  id: `pr-${number}`,
  url: `https://github.com/Numo/WorkTimePlanning/pull/${number}`,
  repository: 'Numo/WorkTimePlanning',
  number,
  title: '',
  labels: [],
  isDraft: false,
  reviewStatus: null,
  hasConflicts: false,
  checkState: 'SUCCESS',
  author: 'Akims',
  createdAt: ago(HOUR),
  updatedAt: ago(10),
  ...fields,
});

const issue = (key: string, status: string, fields: Partial<JiraItem>): JiraItem => ({
  source: 'jira',
  id: key,
  key,
  url: `https://example.com/browse/${key}`,
  title: '',
  status,
  statusCategory: 'indeterminate',
  priority: 'Medium',
  issueType: 'Task',
  labels: [],
  isFlagged: false,
  updatedAt: ago(3 * HOUR),
  ...fields,
});

const WORKFLOWS = [
  {
    ref: { owner: 'Numo', repo: 'WorkTimePlanning', file: 'cicd.yml' },
    name: 'CI/CD',
    state: 'success',
    url: 'https://example.com/workflow-1',
    runUrl: 'https://example.com/run-1',
    eventAt: ago(11),
  },
  {
    ref: { owner: 'Numo', repo: 'WorkTimePlanning', file: 'qa-nightly.yml' },
    name: 'QA-Nightly',
    state: 'failure',
    url: 'https://example.com/workflow-2',
    runUrl: 'https://example.com/run-2',
    eventAt: ago(6 * HOUR),
  },
] satisfies WorkflowStatus[];

const buildSnapshot = (): Snapshot => ({
  sections: {
    reviewRequested: [
      pullRequest(112, {
        title: 'Change settings page font to Comic Sans',
        author: 'Aģita',
        reviewStatus: 'PENDING',
        createdAt: ago(5 * HOUR),
        labels: [LABELS.claudeReview, LABELS.sonar, LABELS.needsHumanReview],
      }),
    ],
    authored: [
      pullRequest(118, { title: 'Add 30 new self-service achievements', isDraft: true, createdAt: ago(2 * HOUR) }),
      pullRequest(115, {
        title: 'Confetti animation on every saved plan',
        createdAt: ago(4 * DAY),
        reviewStatus: 'APPROVED',
        labels: [LABELS.claudeReview, LABELS.sonar, LABELS.readyToGo],
      }),
    ],
    assigned: [
      pullRequest(121, { title: '.NET is lowkey skibidi 🥀 rewrote whole backend in Rust +500 aura fr', author: 'Kārlis', createdAt: ago(DAY), reviewStatus: 'CHANGES_REQUESTED', hasConflicts: true }),
    ],
    jiraAssigned: [
      issue('NUMO-101', 'Open', { title: 'hidden', updatedAt: ago(9 * DAY) }),
      issue('NUMO-102', 'Open', { title: 'hidden', updatedAt: ago(12 * DAY) }),
      issue('NUMO-103', 'Test NOK', { title: 'Iespēja eksportēt plānu .mp3 formātā', issueType: 'Story', updatedAt: ago(10 * DAY) }),
      issue('NUMO-104', 'In Progress', {
        title: 'Suņiem nepareizi rēķina virsstundas',
        issueType: 'Bug',
        updatedAt: ago(HOUR),
        labels: [jiraLabel('dlp.fakts'), jiraLabel('dlp.grafiks')],
      }),
      issue('NUMO-105', 'In Progress', { title: 'Darbinieku filtrs pēc horoskopa zīmes', issueType: 'Story', isFlagged: true }),
      issue('NUMO-110', 'Code Review', { title: 'Pārrēķina pogas krāsa ir pārāk zila', issueType: 'Bug', updatedAt: ago(2 * HOUR) }),
      issue('NUMO-106', 'Waiting to Merge', { title: 'hidden', updatedAt: ago(5 * HOUR) }),
      issue('NUMO-107', 'Ready for Test', { title: 'hidden', updatedAt: ago(DAY) }),
      issue('NUMO-108', 'Ready for Test', { title: 'hidden', updatedAt: ago(2 * DAY) }),
    ],
    jiraFilter: [issue('NUMO-109', 'Code Review', {
      title: 'Darbinieku vēlmju iesniegšana ar SMS',
      issueType: 'Story',
      priority: 'Low',
    })],
  },
  errors: {},
  pullRequestCounts: {
    'NUMO-104': { open: 0, draft: 1, merged: 0, approved: 0 },
    'NUMO-106': { open: 1, draft: 0, merged: 0, approved: 0 },
    'NUMO-108': { open: 0, draft: 0, merged: 1, approved: 0 },
    'NUMO-110': { open: 0, draft: 0, merged: 1, approved: 0 },
  },
  workflows: WORKFLOWS,
  refreshedAt: new Date().toISOString(),
});

const COLLAPSED_STATUSES = ['Open', 'Waiting to Merge', 'Ready for Test'];

// Goes through the functions the extension itself uses, so the stored shapes cannot drift from the real ones.
export const seedSampleData = async (): Promise<void> => {
  await saveSettings({ jiraEmail: 'dev@example.com', jiraFilterJql: 'assignee is not EMPTY' });
  await Promise.all([setToken('github', 'sample'), setToken('jira', 'sample')]);
  await saveSnapshot(buildSnapshot());
  await saveWorkflowRefs(WORKFLOWS.map(({ ref }) => ref));
  await saveCollapsedStatuses(COLLAPSED_STATUSES.reduce(toggleCollapsed, []));
};
